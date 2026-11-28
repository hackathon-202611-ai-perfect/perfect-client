# ui 에이전트 보고서 — 타일 회전 (에디터)

## 만든/수정한 파일 (모두 `client/src/editor/**`)
신규:
- `rotation.ts`: `rotationFor`(회전 불가면 0), `normalizeRotations`(없거나 길이가 안 맞으면 0으로 채움), `turn`, `ROTATION_INFO`(화살표·라벨)
- `brushStore.ts`: 현재 브러시(타일 + 방향) 저장소. `useSyncExternalStore` 기반이며 `rotateBrush`·`setBrushTile`·`useBrush`를 제공합니다.
- `editor.css`: 브러시 방향 패널 스타일. ToolPanel에서 import합니다(styles.css는 이번 담당이 아니라 분리).

수정:
- `drawTiles.ts`: `drawTile(ctx, kind, x, y, size, rotation = 0)`로 바뀌었습니다.
  - 책상을 새로 그렸습니다. rotation 0에서 모니터·키보드가 위쪽, 의자(좌석 + 등받이)가 셀 아래 가장자리에 작게 있습니다.
  - 회전은 `ctx.rotate` 대신 16×16 격자 사각형 좌표를 셀 중심 기준 시계 방향으로 변환해서 처리합니다. 픽셀이 선명하게 유지되고 어떤 줌에서도 같습니다.
  - 바닥 체크 패턴은 회전하지 않습니다. 회전 불가 타일은 rotation을 무시합니다.
- `history.ts`: `Snapshot`에 `rotations: Rotation[]`를 추가했습니다. 실행 취소/다시 실행에 자동으로 포함됩니다.
- `tools.ts`: 연산이 Snapshot 단위로 바뀌었습니다(`paintCells`, `fillRect`, `floodFill`, `rotateCell`, `resizeDoc`). 회전 도구 `T`를 추가했습니다.
- `templates.ts`: 두 템플릿 모두 회전을 0으로 채웁니다.
- `useEditorState.ts`:
  - 문서에 rotations를 포함합니다. `load`(없으면 0), `input.rotations`(저장), dirty 판정에도 반영됩니다.
  - 브러시를 brushStore로 옮겼습니다(`ed.tile`/`ed.setTile`은 그대로 동작). `brushRotation`/`rotateBrush`도 노출합니다.
  - `beginStroke(cell, erase, mods)`에 Shift 정보를 추가했습니다.
- `useEditorShortcuts.ts`: `Q`는 시계, `Shift+Q`는 반시계 방향으로 브러시를 회전합니다.
- `components/MapCanvas.tsx`:
  - 타일마다 회전을 적용해 그립니다.
  - 호버 미리보기: 브러시·사각형·페인트통·지우개에서 현재 타일과 방향을 반투명(0.55)하게 보여줍니다.
  - 회전 도구일 때는 회전 가능한 칸만 강조 테두리를 표시합니다.
  - Shift+클릭을 전달합니다.
- `components/ToolPanel.tsx`: "브러시 방향" 섹션(방향이 반영된 책상 아이콘, ↓/←/↑/→ 라벨, [↻ 회전 Q] 버튼 — Shift+클릭은 반시계)을 추가했습니다. 팔레트 책상 아이콘도 현재 방향을 보여줍니다. 회전 도구와 단축키 안내문·툴팁을 갱신했습니다.
- `components/TileIcon.tsx`: `rotation` prop을 추가했습니다.
- `components/StatusBar.tsx`: 호버한 칸이 책상이면 방향을 표시합니다(예: "→ 의자 오른쪽").
- `constants.ts`: `HOVER_PREVIEW_ALPHA`를 추가했습니다.

`pages/`, `game/`, `shared/`, `server/`, `styles.css`는 수정하지 않았습니다. EditorPage는 그대로입니다. 필요한 값은 기존 props(`doc`, `ed`)와 brushStore로 전달했고, `ed.beginStroke`는 세 번째 인자(Shift)를 받도록 넓혀서 EditorPage가 바뀌지 않아도 동작합니다.

## 동작 요약
- 방향이 있는 타일(현재 `desk`)을 칠하면 브러시 방향이 적용됩니다. 회전 불가 타일로 칠한 칸은 0이 됩니다. 브러시·사각형·페인트통 모두 같은 규칙입니다.
- 회전 도구(T): 클릭하면 시계 방향 90°, Shift+클릭하면 반시계 방향입니다. 회전 불가 타일은 무시하고 히스토리에도 남지 않습니다. 한 번 클릭이 실행 취소 1단계입니다.
- 스포이드: 타일을 가져오고, 방향이 있는 타일이면 방향도 가져옵니다. 방향 없는 타일(벽 등)을 집으면 브러시 방향은 그대로 둡니다(의미 없는 0으로 덮지 않기 위해서입니다).
- 크기 변경은 왼쪽 위 기준으로 타일과 회전을 함께 유지합니다. 템플릿은 회전을 0으로 둡니다. 저장할 때 `MapInput.rotations`를 항상 보내고(서버가 전부 0이면 생략), 불러올 때 rotations가 없으면 0으로 채웁니다.

## 확인한 방법
- `cd client && npx tsc --noEmit` 통과(exit 0).
- 임시 포트에서 실제로 실행했습니다(server :3301 + scratchpad 데이터 파일, vite :5301 `API_URL`/`PORT`). 헤드리스 Chrome + CDP로 실제 키·마우스 입력을 넣었습니다. 끝난 뒤 모든 프로세스를 종료했습니다.
  - Q 후 "← 의자 왼쪽", Shift+Q 두 번 후 "→ 의자 오른쪽"이 표시됐습니다.
  - 책상을 0/1/3 방향으로 칠하고, 벽을 칠하고, 회전 도구 클릭과 Shift+클릭, 벽 클릭(무시)을 거쳐 Ctrl+Z → Ctrl+Shift+Z를 했습니다. 이어서 스포이드(방향 "→" 가져옴), 사각형 책상 3칸, 가로 20으로 축소, 저장 순서로 진행했습니다.
  - 서버 결과: (3,3) desk:1, (5,3) desk:0, (7,3) desk:3, (9,3) wall:0, 8행 desk:3 ×3. 모두 기대값과 일치합니다.
  - `/editor/:id`를 다시 열면 상태바에 "책상 · → 의자 오른쪽"이 나오고, 상태는 "저장됨"(회전까지 동일하게 복원)이었습니다.
- 스크린샷으로 확인: 4방향 책상 모양(의자 위치), 반투명 호버 미리보기, 브러시 방향 패널. 1000px과 360px 모두 확인했고, 라벨이 버튼에 가려지던 문제는 고쳤습니다.

## 남은 문제 / 참고
- 브러시(타일 + 방향)는 모듈 단위 저장소라서, 같은 탭에서 다른 맵 에디터로 옮겨 가도 마지막 브러시가 유지됩니다(의도한 동작).
- 스포이드는 기존처럼 직전 도구로 돌아갑니다. 직전 도구가 회전 도구였다면 회전 도구로 돌아갑니다.
- 게임 쪽 책상 그림은 game 에이전트가 따로 그립니다. 같은 규칙(0 = 모니터 위, 의자 아래)이지만 픽셀 디자인은 다를 수 있습니다.
- 계약 변경 요청: 없음.

## README에 들어갈 내용
```
client/src/editor
├─ rotation.ts       # 회전 정규화·회전 계산·방향 라벨
├─ brushStore.ts     # 현재 브러시(타일+방향) — 팔레트·캔버스·단축키 공유
├─ drawTiles.ts      # drawTile(ctx, kind, x, y, size, rotation)
├─ tools.ts          # paintCells / fillRect / floodFill / rotateCell / resizeDoc
├─ history.ts        # Snapshot { width, height, tiles, rotations }
└─ components/       # ToolPanel(브러시 방향), MapCanvas(호버 미리보기) …
```
- 회전은 `Rotation`(0~3, 시계 방향 90°) 배열을 tiles와 나란히 문서에 보관하고, 회전 불가 타일은 항상 0입니다.
- 책상 rotation 0 = 모니터 위 / 의자 아래이고, r은 그 그림을 셀 중심 기준 시계 방향 r×90° 돌린 모양입니다(16×16 격자 좌표 변환).
- Q/Shift+Q로 브러시 방향을 바꾸고, T(회전 도구) 클릭으로 놓인 책상을 돌립니다(Shift는 반시계). 스포이드는 방향도 가져옵니다.
- 모든 편집(칠하기·회전·크기 변경·템플릿)은 Snapshot 단위로 실행 취소/다시 실행됩니다.
