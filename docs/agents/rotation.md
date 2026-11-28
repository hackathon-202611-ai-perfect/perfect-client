# 작업: 타일 회전 (ui · game 공통 명세)

계약 변경 (오케스트레이터가 이미 반영, `shared/src/index.ts`):
- `type Rotation = 0|1|2|3` — 시계 방향 90° 단위
- `ROTATABLE_TILES` — 지금은 `desk` 만. 회전 불가 타일의 값은 항상 0으로 취급
- `OfficeMap.rotations?: Rotation[]` / `MapInput.rotations?` — tiles 와 같은 길이, 없으면 전부 0
- `rotationAt(map, x, y)` 헬퍼
- 서버는 저장 시 회전 불가 타일 값을 0으로 정리하고, 회전이 전부 0이면 필드를 생략합니다.

## 책상 모양 규칙 (에디터와 게임이 똑같이 그려야 함)
- rotation 0: 모니터가 셀 **위쪽**, 의자(앉는 자리 쪽)가 셀 **아래쪽** — 의자를 책상 셀 안 아래 가장자리에 작게 그림
- 회전 r 은 rotation 0 그림을 셀 중심 기준 시계 방향 r×90° 돌린 모양
  → 의자 쪽: 0=아래, 1=왼쪽, 2=위, 3=오른쪽
- 모니터가 위를 볼 때 그림자/높이감은 회전과 함께 돌아가도 괜찮음(단순하게 ctx.rotate 로 처리 권장)

## ui 에이전트 (에디터)
담당: `client/src/editor/**`, `client/src/components/**` (game/, shared/, server/ 금지)
1. `drawTile(ctx, kind, x, y, size, rotation = 0)` — 위 규칙대로. 팔레트 아이콘, 썸네일도 이 함수 사용.
2. 에디터 문서 상태에 `rotations` 배열(tiles 와 같은 길이) 추가. 실행 취소/다시 실행, 크기 변경(내용 유지), 템플릿(0으로 채움), 저장(`MapInput.rotations`), 불러오기(없으면 0) 모두 반영.
3. **브러시 방향**: 도구 패널에 현재 방향 표시 + [↻ 회전] 버튼, 단축키 `Q`(시계)/`Shift+Q`(반시계). 회전 가능한 타일을 칠할 때 이 방향이 적용되고, 회전 불가 타일을 칠하면 그 칸은 0.
   팔레트의 책상 아이콘과 캔버스 호버 미리보기(반투명)에 현재 방향이 보이게.
4. **회전 도구** (단축키 `T`): 놓여 있는 회전 가능한 타일을 클릭하면 시계 방향 90°, Shift+클릭은 반시계. 회전 불가 타일 클릭은 무시. 실행 취소 1단계.
5. 스포이드는 타일과 방향을 같이 가져옴.
6. 단축키 안내문/툴팁 갱신. 검증: `cd client && npx tsc --noEmit`. 끝나면 `docs/agents/reports/ui-rotation.md` 에 보고서 쓰고 DONE.

## game 에이전트 (오피스)
담당: `client/src/game/**` (editor/, components/, shared/, server/ 금지)
1. 맵 렌더링에서 `rotationAt` 으로 책상을 위 규칙대로 회전해서 그리기 (의자 포함).
2. `map:updated` 로 회전만 바뀌어도 다시 그려지게.
3. 구역 판정은 지금처럼 유지(책상과 상하좌우로 붙은 칸 = 'desk').
4. 검증: `cd client && npx tsc --noEmit`, 가능하면 임시 포트(:3201 서버, :5201 vite — `API_URL`/`PORT` 환경변수로 가능)로 회전된 책상이 보이는지 스크린샷 확인 후 종료. 5173/3001 은 사용 중이니 건드리지 말 것.
   끝나면 `docs/agents/reports/game-rotation.md` 에 보고서 쓰고 DONE.

참고: 이제 폴더별 독립 프로젝트입니다 (`client/`, `server/` 각자 `npm run dev`, 루트 워크스페이스 없음).
