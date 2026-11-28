# 작업: game (이름: game) — 오피스 접속(Phaser) + 멀티플레이
담당 파일: `client/src/pages/OfficePage.tsx`, `client/src/game/**`.
**건드리지 말 것**: 다른 pages, `client/src/avatar/**`(ui 담당, 동시 작업 중 — import만), styles.css(필요한 스타일은 `game/office.css` 를 만들어 import).

## 흐름
`/office/:mapId` → `loadProfile()` 없으면(닉네임 비었으면) `/join/:mapId` 로 replace.
→ `io()` (socket.io-client, 같은 origin, 타입 `Socket<ServerToClientEvents, ClientToServerEvents>`) 연결 → `room:join` ack 의 map/self/players 로 Phaser 게임 시작.
실패 시 오류 화면(재시도/홈). 언마운트 시 `room:leave`, socket 끊기, `game.destroy(true)` — React StrictMode 이중 마운트에서도 소켓/게임이 중복되지 않게.

## Phaser (`game/OfficeScene.ts` 등)
- 타일을 코드로 그린 텍스처로 렌더링(바닥/벽/회의실/책상/화분/spawn — 에디터와 비슷한 톤, 벽은 약간 높이감). 맵 크기 = width*TILE_SIZE.
- 아바타: `buildAvatarSheet(appearance)` 캔버스 → `this.textures.addSpriteSheet(appearanceKey(a), canvas, {frameWidth: FRAME_W, frameHeight: FRAME_H})` (이미 있으면 재사용). 방향별 걷기 애니메이션 생성. origin(0.5, 1-2/FRAME_H) 로 발 기준. 발밑 그림자 타원. 닉네임 라벨(배경 있는 작은 텍스트), y-정렬 depth.
  ※ renderAvatar.ts 는 지금 STUB 이고 ui가 교체 중 — 시그니처만 의존하세요.
- 이동: 방향키 + WASD, 속도 ~140px/s, 대각선 정규화. 충돌: `isSolid(tileAt(...))` 로 발 주변 작은 박스(가로 ~16px, 세로 ~8px) 축별 분리 판정(벽 미끄러짐). 맵 밖 금지.
- 카메라 follow, bounds, 줌(휠 또는 +/- 버튼, 1~3, 기본 2), roundPixels/pixelArt.
- 네트워크: 이동/방향 변경 시 최대 15Hz `player:move`, 멈출 때 한 번 moving:false. 다른 플레이어는 받은 위치로 보간(lerp), moving 플래그로 애니메이션.
  `player:joined/moved/left/zone`, `map:updated`(타일 다시 그림, 내 위치가 벽이면 spawn 이동) 처리.
- 구역: 내 발 셀이 meeting 이면 'meeting', 아니면 상하좌우에 desk 가 인접하면 'desk', 그 외 null. 바뀔 때만 `player:zone` 전송. 다른 사람 머리 위 상태 점: meeting=파랑, 그 외 초록.
  회의실 안에 있을 땐 화면 상단 배너 "회의실 — (마이크/카메라는 이후 단계에서 연결됩니다)".
- 입력이 HTML input 에 포커스일 땐 키 입력 무시.

## React HUD (OfficePage, Phaser 캔버스 위 오버레이)
- 좌상단: 맵 이름, 연결 상태 점, 내 구역 배지(회의실 / 내 자리 / 로비).
- 우상단: 접속자 목록(작은 아바타 썸네일 `drawAvatarFrame` 로 canvas에 그림 + 닉네임 + 구역), 접기 가능.
- 하단: [초대 링크 복사] (`/join/:mapId`), [아바타 변경] (→ /join/:mapId), [나가기] (→ /), 조작 안내(방향키/WASD).
- Phaser → React 상태 전달은 간단한 이벤트 emitter(`game/bus.ts`).
- 모바일 폭에서도 HUD가 겹치지 않게. (터치 이동은 선택: 탭한 지점으로 직선 이동이면 충분)
