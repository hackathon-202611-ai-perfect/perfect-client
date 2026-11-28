# game 에이전트 보고서 — 오피스 접속(Phaser) + 멀티플레이

## 만든/수정한 파일
- `client/src/pages/OfficePage.tsx` (교체) — 프로필 확인 → 없으면 `/join/:mapId` replace, 세션 훅 + HUD 조립
- `client/src/game/`
  - `constants.ts` — 속도·충돌 박스·전송 빈도·줌·색 등 상수
  - `bus.ts` — Phaser ↔ React 타입 이벤트 버스 (게임 인스턴스마다 1개)
  - `createGame.ts` — Phaser.Game 생성 (RESIZE, pixelArt, roundPixels)
  - `useOfficeSession.ts` — 소켓 연결 → `room:join` → 게임 생성, 접속자/구역/줌/연결 상태를 React 상태로 노출, 재접속 시 재-join
  - `net/socket.ts` — `io({forceNew})` + `joinRoom()`(8초 타임아웃 Promise)
  - `scenes/OfficeScene.ts` — 맵 렌더, 카메라 follow/bounds/줌, 소켓 이벤트(joined/moved/zone/left/map:updated), 휠 줌·클릭/탭 이동
  - `controllers/input.ts` — 방향키+WASD 벡터, HTML 입력 포커스 시 무시, 방향 계산
  - `controllers/LocalPlayer.ts` — 이동(대각선 정규화, 축별 충돌), 구역 계산/전송, 15Hz 전송 + 멈춤 1회
  - `controllers/RemotePlayers.ts` — 원격 아바타 lerp 보간(멀면 스냅), moving 으로 애니메이션
  - `entities/avatarTexture.ts` — `buildAvatarSheet` → `addSpriteSheet(appearanceKey)` 캐시 + 방향별 걷기 애니메이션
  - `entities/Avatar.ts` — 그림자 + 스프라이트(origin 발 기준) + 닉네임 라벨 + 상태 점, y-정렬 depth
  - `world/tileTextures.ts` — 타일 종류별 캔버스 그리기(체크 바닥, 높이감 있는 벽, 카펫 회의실, 책상+모니터, 화분, spawn 링)
  - `world/mapLayer.ts` — 맵 전체를 CanvasTexture 1장으로 그려 Image 로 표시, 맵 변경 시 재생성
  - `world/collision.ts` — 발 박스(16×8) 판정, 축별 이동(벽 미끄러짐), spawn 지점 찾기
  - `world/zones.ts` — 발 셀 기준 meeting / desk(상하좌우 인접) / null, 한국어 라벨
  - `hud/StatusPanel.tsx` · `hud/PlayerList.tsx` · `hud/AvatarThumb.tsx` · `hud/BottomBar.tsx` · `hud/MeetingBanner.tsx` · `hud/SessionOverlay.tsx`
  - `office.css` — HUD 전용 스타일(styles.css 는 건드리지 않음, 토큰 변수만 사용)

다른 담당 파일(avatar/**, 다른 pages, styles.css, lib, main.tsx, shared)은 수정하지 않았습니다. avatar 는 `renderAvatar.ts` 의 공개 시그니처(`buildAvatarSheet`, `drawAvatarFrame`, `appearanceKey`, `FRAME_W/H`, `FRAMES_PER_DIR`, `DIRECTIONS`)만 import 합니다.

## 동작 요약
- StrictMode 이중 마운트: effect cleanup 이 `room:leave` → `removeAllListeners` → `disconnect` → `game.destroy(true)` 를 수행하고, `cancelled` 플래그로 늦게 온 ack 를 무시 → 소켓/게임 중복 없음 (실측: 서버에 join 1회만 도착).
- 연결 실패/`ack.ok=false`/타임아웃 → 오류 화면(다시 시도/홈으로). 입장 후 끊기면 상태 점 빨강(깜빡임), socket.io 자동 재연결 시 재-join 하고 `session:reset` 으로 씬 갱신.
- `map:updated`: 타일 다시 그림, 카메라 bounds 갱신, 내 발 박스가 막혔으면 spawn 으로 이동 후 즉시 전송, 구역 재계산. HUD 맵 이름도 갱신.
- 구역 바뀔 때만 `player:zone` 전송. 다른 사람 머리 위 점: 회의실=파랑, 그 외 초록. 회의실이면 상단 배너.
- 줌: 휠 / HUD −,+ 버튼, 1~3(0.5 단위), 기본 2. 클릭/탭한 지점으로 직선 이동(막히면 취소, 키 입력 시 취소).

## 확인한 방법
- `client` 에서 `npx tsc --noEmit` — 내 파일 오류 0. (마지막 실행 시 `src/editor/components/MapCanvas.tsx` 의 `../useEditorShortcuts` 누락 오류 1건이 있었는데, ui 에이전트 진행 중 파일입니다.)
- 임시 포트로 실측: 서버 `PORT=3291`(임시 DATA_FILE), Vite 는 스크래치패드의 별도 스크립트로 5291(프록시 → 3291) — 저장소 설정 파일은 수정하지 않음. 테스트 후 모두 종료.
- headless Chrome + CDP 스크립트 + socket.io 봇 클라이언트:
  - 화면: 맵/벽 높이감/책상/spawn, 내 아바타 + 봇 아바타(걷기 애니메이션), 라벨, HUD 전부 렌더 확인(스크린샷).
  - 키 입력(←, W): 봇이 `player:moved` 를 ~15Hz 로 수신, 멈출 때 `moving:false` 1회 수신.
  - REST PUT 으로 바닥을 meeting 으로 변경 → `map:updated` → 내 구역 '회의실', 배너 표시, 맵 이름 갱신, 봇이 `player:zone: meeting` 수신. 원복 시 다시 '로비'.
  - 캔버스 수 = Phaser 1 + 썸네일 2 (게임 중복 없음).
- tsx 로 collision/zones 단위 확인: 벽 앞 정지, 대각선 미끄러짐, 맵 밖 차단, 책상 인접 'desk'.
- 발견·수정한 버그: 서버가 30Hz 초과 패킷을 버려서, 이동 직후 보낸 멈춤 패킷이 사라지면 상대 화면에서 계속 걸었음 → 멈춤/방향 패킷도 전송 간격(66ms)을 지키도록 수정, 재검증 완료.

## 남은 문제 / 참고
- 계약 변경 요청: 없음.
- `addSpriteSheet` 는 타입 선언상 이미지만 받지만 런타임에 캔버스도 받으므로 `as unknown as HTMLImageElement` 로 넘김 (주석 명시).
- 재접속 시 서버가 새 spawn 위치를 주므로 위치가 spawn 으로 돌아감(JoinRequest 에 위치 필드가 없어서). 필요하면 이후 계약에 선택적 위치 추가를 고려.
- 아바타 텍스처는 외형별로 캐시되어 HMR 로 renderAvatar 가 바뀌어도 새로고침 전까지 이전 그림 유지(개발 중에만 해당).
- 봇처럼 `player:zone` 을 보내지 않는 클라이언트는 목록에서 '로비' 로 보임(서버 상태 그대로 표시).

## README에 들어갈 내용
```
client/src/
├─ pages/OfficePage.tsx        # /office/:mapId — 프로필 확인, 세션 훅 + HUD 조립
└─ game/
   ├─ useOfficeSession.ts      # 소켓 연결 → room:join → Phaser 게임 생성/정리, React 상태
   ├─ createGame.ts            # Phaser.Game 설정
   ├─ bus.ts                   # Phaser ↔ React 이벤트 버스
   ├─ constants.ts             # 속도, 충돌 박스, 전송 빈도, 줌 …
   ├─ net/socket.ts            # socket.io 연결 + joinRoom
   ├─ scenes/OfficeScene.ts    # 맵/카메라/줌/소켓 이벤트
   ├─ controllers/             # input(키보드) · LocalPlayer(내 이동/전송) · RemotePlayers(보간)
   ├─ entities/                # Avatar(스프라이트+라벨+상태 점) · avatarTexture(시트/애니 캐시)
   ├─ world/                   # tileTextures · mapLayer · collision · zones
   ├─ hud/                     # StatusPanel · PlayerList · AvatarThumb · BottomBar · MeetingBanner · SessionOverlay
   └─ office.css
```
- 접속하면 `room:join` 응답(map/self/players)으로 Phaser 씬을 시작합니다. 타일은 외부 에셋 없이 캔버스 코드로 그려 텍스처 한 장으로 올립니다.
- 아바타는 `buildAvatarSheet(appearance)` 캔버스를 외형별 스프라이트시트로 등록하고, 방향별 걷기 애니메이션을 씁니다. 발 기준 좌표, y값으로 depth 를 정렬합니다.
- 이동은 방향키/WASD(또는 클릭/탭), 140px/s, 대각선은 정규화합니다. 발 주변 16×8 박스를 x/y 축 따로 판정해 벽을 따라 미끄러집니다.
- 위치는 최대 15Hz 로 `player:move` 전송, 멈추면 `moving:false` 를 한 번 보냅니다. 다른 사람은 받은 위치로 lerp 보간합니다.
- 구역: 발 셀이 회의실이면 'meeting', 책상과 상하좌우로 붙어 있으면 'desk'. 바뀔 때만 `player:zone` 전송, 회의실에서는 상단 배너가 뜹니다.
- 에디터에서 맵을 저장하면 `map:updated` 로 즉시 다시 그리고, 내 자리가 막히면 spawn 으로 옮깁니다.
- Phaser → React 는 `bus.ts`(구역·줌), 접속자 목록은 React 가 소켓 이벤트를 직접 구독합니다. 언마운트 시 leave → disconnect → game.destroy 로 정리합니다(StrictMode 안전).
