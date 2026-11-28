# ui 에이전트 보고서 — 아바타 커스터마이징 + 맵 에디터 + 홈

## 만든/수정한 파일
수정: `client/src/avatar/renderAvatar.ts` (export 시그니처·상수 그대로, 구현 교체), `client/src/pages/{HomePage,JoinPage,EditorPage}.tsx`, `client/src/styles.css`

신규:
- `client/src/avatar/`: `constants.ts`, `color.ts`(hex 섞기/명암), `pixelGrid.ts`(논리 픽셀 버퍼 + 자동 외곽선 + 좌우 반전 + RLE blit), `palette.ts`(Appearance → 명암 포함 색 묶음), `presets.ts`(스와치·옵션 라벨·랜덤), `parts/pose.ts`, `parts/body.ts`, `parts/head.ts`, `parts/hair.ts`, `parts/accessory.ts`
- `client/src/components/`: `AppHeader.tsx`, `AvatarPreview.tsx`, `PreviewStage.tsx`, `AvatarCustomizer.tsx`, `SwatchPicker.tsx`, `OptionPicker.tsx`, `MapCard.tsx`, `InviteJoinForm.tsx`, `CopyButton.tsx`, `friendlyError.ts`
- `client/src/editor/`: `constants.ts`, `tileInfo.ts`, `tools.ts`, `history.ts`, `templates.ts`, `drawTiles.ts`, `useEditorState.ts`, `useEditorShortcuts.ts`, `components/{EditorTopBar,SizeControl,ToolPanel,TileIcon,MapCanvas,StatusBar,InvitePanel}.tsx`

모든 파일 맨 위에 역할 주석이 있고, 가장 긴 파일은 styles.css(256줄)입니다. 의존성 추가 없음, 계약·lib·main.tsx 수정 없음.

## 동작 요약
- **아바타**: 32×48 프레임을 PixelGrid에 부위별(다리 → 몸통/팔 → 머리/얼굴 → 머리카락 → 액세서리)로 그린 뒤, 4방향 자동 외곽선(#1b1626)을 두릅니다. 왼쪽 방향은 오른쪽 방향을 좌우 반전해 만듭니다. 걷기는 0=서기, 1·3=다리 교차, 2=중간이고, 1·3 프레임에서 상체가 1px 올라갑니다. 발바닥은 y45, 외곽선은 y46입니다. 그림자는 그리지 않습니다. 머리 스타일 5종·액세서리 3종 모두 정면·옆·뒷모습이 따로 있습니다(뒷모습은 머리카락이 덮고, 안경은 뒤에서 안 보임). 프레임 결과는 캐시합니다(최대 600개).
- **/join/:mapId**: 맵을 불러오고, 실패하면 오류 카드와 홈 링크를 보여줍니다. 닉네임은 1~12자입니다. 피부·머리스타일·머리색·상의·하의·액세서리를 고르고, 색은 프리셋 스와치와 커스텀 color input 중에서 고릅니다. 머리스타일·액세서리 버튼에는 얼굴 썸네일이 있습니다. 미리보기는 5배 크기이고 걷기 애니메이션·회전 버튼·자동 회전·🎲랜덤을 지원합니다. `loadProfile`로 이전 값을 복원하고, 입장하면 `saveProfile` 후 `/office/:id`로 이동합니다.
- **/editor, /editor/:mapId**:
  - 도구: 브러시(B), 사각형(R), 페인트통(G), 지우개(E, floor로 칠함), 스포이드(I, 고른 뒤 이전 도구로 복귀). 타일은 1~7 키로 고릅니다. 우클릭 드래그는 지우기입니다.
  - 캔버스는 타일 레이어와 오버레이 2장입니다. 드래그 중 건너뛴 칸은 브레젠험 직선으로 메웁니다. 휠로 커서 기준 줌, 스페이스+드래그(또는 휠 클릭)로 팬, +/- 키로 줌합니다. 상태바에 호버 좌표·타일 이름이 나옵니다.
  - 실행 취소/다시 실행은 Ctrl/⌘+Z, Ctrl+Shift+Z, Ctrl+Y이며 100단계입니다. 크기 변경·템플릿 적용도 되돌릴 수 있습니다.
  - 상단 바: 이름, 가로×세로(10~60, 기존 내용은 왼쪽 위 기준 유지, 새 칸은 floor), 템플릿("빈 방"=현재 크기 외벽+바닥+중앙 spawn / "기본 오피스"=28×18, 회의실 2개·책상 18개·화분·spawn 2개), 저장 상태, 저장(Ctrl+S).
  - 저장 전에 `validateMapInput`으로 검사합니다. 새 맵은 `createMap` 후 `/editor/:id`로 replace되고, 기존 맵은 `updateMap`입니다. 저장에 성공하면 초대 링크 패널(복사 + 입장하기)이 뜹니다.
  - 저장 안 된 변경이 있으면 새로고침·탭 닫기 때 beforeunload 경고가 뜨고, 에디터 안의 홈·입장 버튼은 confirm으로 확인합니다.
- **/**: 히어로("감시 대신 AI 완료 인증"과 내 아바타 자동 회전 미리보기), 새 맵 만들기, 초대 링크 붙여넣기 입력(`/join|/office|/editor/<id>` 링크나 ID 그대로 → `/join/:id`), 맵 카드 목록(이름·크기·접속자·수정일, 입장/편집/삭제 — 삭제는 confirm 후)이 있습니다. 서버에 연결되지 않으면 친절한 오류와 다시 시도 버튼을 보여줍니다.
- **스타일**: 기존 토큰은 그대로 두고 확장만 했습니다. 다크 SaaS 톤이고, 픽셀 캔버스에는 `.pixelated`를 씁니다. 860px 이하에서는 에디터 사이드바가 가로 스트립으로 바뀌고 한 컬럼 레이아웃이 됩니다. 360px 폭에서 확인했습니다.

## 확인한 방법
- `client`에서 `npx tsc --noEmit` 통과(exit 0).
- 아바타 시트(6개 외형 × 4방향 × 4프레임)와 기본 오피스 템플릿을 PNG로 렌더링해 육안으로 확인했습니다.
- server를 PORT=3101(데이터 파일은 scratchpad), vite를 5273(임시 설정, 끝나고 삭제)에서 띄워 headless Chrome으로 확인했습니다.
  - 데스크톱 1280px과 iframe 360px에서 홈·입장·에디터 스크린샷을 확인했습니다. 모바일에서 홈 히어로 아바타가 박스를 넘치던 문제는 고쳤습니다.
  - CDP로 실제 입력을 넣어 확인한 시나리오: 책상 드래그 6칸 / 사각형 회의실 4×3 / 벽 1칸 후 Ctrl+Z / 페인트통 후 Ctrl+Z / 사각형 Ctrl+Z → Ctrl+Shift+Z / 우클릭 지우기 / 스포이드 후 브러시 복귀 / 가로 26으로 변경 → 만들기.
  - 결과: URL이 `/editor/<id>`로 바뀌고 초대 링크 패널이 떴습니다. API 결과는 26×16, desk 5, meeting 13, (10,10)=floor로 기대값과 정확히 일치했습니다. 이어서 Ctrl+S로 PUT된 것을 확인했습니다.
  - 입장 페이지에서 닉네임 입력·헤드셋 선택 후 입장하면 `/office/<id>`로 이동하고 localStorage 프로필이 저장된 것을 확인했습니다. 테스트 맵은 삭제했고, 3101/5273/9333 프로세스는 모두 종료했습니다.

## 남은 문제 / 참고
- BrowserRouter(데이터 라우터 아님)에서는 `useBlocker`를 쓸 수 없어서, 브라우저 뒤로가기는 이탈 경고가 뜨지 않습니다. 새로고침·탭 닫기와 에디터 안의 버튼 이동만 경고합니다. 필요하면 main.tsx를 `createBrowserRouter`로 바꾸는 것을 제안합니다(오케스트레이터 판단).
- 홈 맵 카드에는 미니맵 썸네일이 없습니다. MapSummary에 tiles가 없어서인데, 필요하면 계약에 썸네일 정보를 추가해야 합니다(선택 사항, 계약 변경 요청 아님).
- 템플릿 적용과 삭제는 `window.confirm`을 씁니다.
- 계약 변경 요청: 없음.

## README에 들어갈 내용
```
client/src
├─ avatar/                 # 코드로 그리는 픽셀 아바타
│  ├─ renderAvatar.ts      # 공개 API: drawAvatarFrame / buildAvatarSheet / appearanceKey
│  ├─ pixelGrid.ts         # 논리 픽셀 버퍼(자동 외곽선·반전·blit)
│  ├─ palette.ts color.ts  # 외형 → 명암 색
│  ├─ presets.ts           # 스와치·옵션·랜덤
│  └─ parts/               # pose, body, head, hair, accessory
├─ editor/                 # 맵 에디터 로직
│  ├─ useEditorState.ts    # 문서·도구·스트로크·히스토리·dirty
│  ├─ tools.ts history.ts templates.ts drawTiles.ts tileInfo.ts useEditorShortcuts.ts
│  └─ components/          # EditorTopBar, ToolPanel, MapCanvas, StatusBar, InvitePanel …
├─ components/             # 여러 페이지 공용 UI (AvatarPreview, AvatarCustomizer, MapCard, CopyButton …)
└─ pages/                  # HomePage, JoinPage, EditorPage (+ game 담당 OfficePage)
```
- 아바타는 32×48 논리 픽셀 버퍼에 부위별로 그린 뒤 외곽선을 자동으로 두르고, 4방향 × 4프레임 스프라이트시트로 만듭니다(왼쪽 = 오른쪽 반전). Phaser와 React 미리보기가 같은 렌더러를 씁니다.
- 에디터 문서는 불변 `tiles` 배열이고, 변경 직전 스냅샷을 히스토리(100단계)에 쌓습니다. 드래그 한 번이 실행 취소 1단계입니다.
- 브러시/지우개 드래그는 브레젠험 직선으로 빈 칸을 메우고, 사각형은 놓을 때 한 번에 칠합니다. 페인트통은 4방향 flood fill입니다.
- 캔버스는 타일 레이어와 오버레이(호버·사각형 미리보기) 2장이라 마우스를 움직여도 타일을 다시 그리지 않습니다. 휠 줌은 커서 아래 지점을 고정합니다.
- 저장 전에 공유 계약의 `validateMapInput`으로 검사하고, 새 맵은 생성 후 `/editor/:id`로 replace합니다. 저장하면 `/join/:id` 초대 링크가 나옵니다.
- 입장 화면은 프로필(닉네임+외형)을 localStorage(`office.profile`)에 저장한 뒤 `/office/:id`로 이동합니다.
