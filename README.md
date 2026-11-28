# client

> **AI 업무 메타버스 오피스** — 감시 대신 AI 완료 인증. 리더의 지시를 AI가 체크리스트로 쪼개고, 메신저 캐릭터가 팀원 책상까지 전달하는 2D 오피스 (해커톤 프로젝트)

## 전체 구성 (저장소 3개)

이 프로젝트는 저장소 3개로 나뉘어 있습니다. **같은 부모 폴더 아래에 `shared` `server` `client` 라는 폴더 이름으로** 나란히 받아야 합니다. server·client가 `../shared` 를 참조하기 때문입니다.

```bash
mkdir hackathon && cd hackathon
git clone <office-shared 저장소 주소> shared
git clone <office-server 저장소 주소> server
git clone <office-client 저장소 주소> client
```

```
hackathon/
├─ shared/   인터페이스 계약 (@office/shared) — 실행 없음
├─ server/   Express + Socket.io   http://localhost:3001
└─ client/   React + Phaser        http://localhost:5173
```

실행 (터미널 2개):
```bash
cd server && npm install && npm run dev
cd client && npm install && npm run dev
```
브라우저에서 http://localhost:5173 → 기본 오피스 [입장] → 닉네임·아바타 고르고 입장.

shared(계약)가 바뀌면 `cd shared && git pull` 후 server·client에서 `npm install` 을 다시 실행합니다.

Vite + React 18 + TypeScript + Phaser 3.

```bash
npm install
npm run dev        # http://localhost:5173
```
`/api`·`/socket.io` 는 `API_URL`(기본 `http://localhost:3001`)로 프록시합니다. 바꾸려면 `.env.example` 을 `.env` 로 복사해 수정하세요. 서버가 먼저 떠 있어야 합니다.

```
src/
├─ main.tsx                # 라우트 (페이지 지연 로딩)
├─ lib/                    # api.ts (REST), profile.ts (localStorage 프로필)
├─ pages/                  # HomePage · JoinPage · EditorPage · OfficePage
├─ components/             # AvatarPreview, AvatarCustomizer, MapCard, CopyButton …
├─ avatar/                 # 픽셀 아바타 렌더러
│  ├─ renderAvatar.ts      # 공개 API: drawAvatarFrame / buildAvatarSheet / appearanceKey
│  ├─ pixelGrid.ts         # 논리 픽셀 버퍼 (자동 외곽선, 좌우 반전)
│  ├─ palette.ts color.ts presets.ts
│  └─ parts/               # pose · body · head · hair · accessory
├─ editor/                 # 맵 에디터
│  ├─ useEditorState.ts    # 문서·도구·히스토리·dirty 상태
│  ├─ tools.ts history.ts templates.ts drawTiles.ts tileInfo.ts useEditorShortcuts.ts
│  └─ components/          # EditorTopBar · ToolPanel · MapCanvas · StatusBar · InvitePanel …
└─ game/                   # 오피스 (Phaser)
   ├─ useOfficeSession.ts  # 소켓 연결 → room:join → 게임 생성/정리 (StrictMode 안전)
   ├─ createGame.ts bus.ts constants.ts
   ├─ net/socket.ts
   ├─ scenes/OfficeScene.ts
   ├─ controllers/         # input · LocalPlayer(이동·충돌·전송) · RemotePlayers(보간)
   ├─ entities/            # Avatar · avatarTexture
   ├─ world/               # tileTextures · mapLayer · collision · zones
   └─ hud/                 # StatusPanel · PlayerList · BottomBar · MeetingBanner …
```

## 핵심 동작
- **아바타**: 4방향 × 4프레임 시트. 왼쪽 방향은 오른쪽을 좌우 반전합니다. React 미리보기와 Phaser가 같은 렌더러를 씁니다.
- **에디터**: 브러시(B) · 사각형(R) · 페인트통(G) · 지우개(E) · 스포이드(I) · 회전(T, Shift+클릭 반대), 브러시 방향 Q/Shift+Q, 타일 1~7, 휠 줌, 스페이스+드래그 팬, 100단계 실행 취소, Ctrl+S 저장. 저장 전에 `validateMapInput` 으로 검사합니다.
- **오피스**: 방향키/WASD/클릭 이동(140px/s). 발 박스 16×8을 축별로 판정해 벽을 따라 미끄러집니다. 15Hz로 위치를 전송하고 다른 사람은 lerp로 보간합니다. 회의실/내 자리 구역을 판정하고, `map:updated` 가 오면 즉시 다시 그립니다.

## 알려진 제한
- 브라우저 뒤로가기는 에디터의 미저장 경고를 띄우지 않습니다 (BrowserRouter → `createBrowserRouter` 전환 시 `useBlocker` 로 해결 가능).
- 재접속 시 위치가 spawn으로 돌아갑니다 (`JoinRequest` 에 위치 필드 없음).
- 에디터(`editor/drawTiles.ts`)와 게임(`game/world/tileTextures.ts`)의 타일 그리기 코드가 따로 있습니다. 공용 모듈로 합칠 후보입니다.

설계 문서(이벤트·데이터 모델): office-shared 저장소의 `docs/architecture.md`
