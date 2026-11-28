# 작업: ui (이름: ui) — 아바타 커스터마이징 + 맵 에디터 + 홈
담당 파일: `client/src/pages/HomePage.tsx`, `client/src/pages/EditorPage.tsx`, `client/src/pages/JoinPage.tsx`, `client/src/avatar/**`, `client/src/components/**`(새로 만들기), `client/src/editor/**`(새로 만들기), `client/src/styles.css`.
**건드리지 말 것**: `client/src/pages/OfficePage.tsx`, `client/src/game/**` (game 에이전트 담당).

디자인: 다크 톤의 깔끔한 SaaS 느낌(styles.css 토큰 확장), 반응형(폭 360px까지 깨지지 않게), 픽셀 아트 캔버스는 `image-rendering: pixelated`.

## 1. 아바타 렌더러 `client/src/avatar/renderAvatar.ts`
현재 STUB. **export 시그니처와 상수(FRAME_W=32, FRAME_H=48, FRAMES_PER_DIR=4, DIRECTIONS 순서, buildAvatarSheet, appearanceKey)는 그대로 유지**하고 `drawAvatarFrame` 을 제대로 구현:
- 귀여운 2~3등신 픽셀 캐릭터, 4방향(down/left/right/up이 실제로 다르게 보이게: 옆모습, 뒷모습은 머리카락으로 덮임), 걷기 4프레임(0=서기, 1/3=다리 교차, 2=중간, 몸 1px 바운스).
- 외곽선(어두운 색), 머리 스타일 5종(short/long/bob/spiky/bald) 구분 가능, 액세서리 3종(glasses/headset/cap) — 방향별로 자연스럽게.
- 발 중앙이 프레임의 (16, 46) 근처. 그림자 타원은 그리지 말 것(game이 그림).
- `game` 에이전트가 이 파일을 Phaser 텍스처로 씁니다(동시 작업 중) — 시그니처 변경 금지.

## 2. 커스터마이징 `/join/:mapId` (JoinPage)
- 맵 정보 로드(`api.getMap`), 없으면 오류 + 홈 링크.
- 닉네임 입력(1~NICKNAME_MAX자), 피부/머리스타일/머리색/상의/하의/액세서리 선택 — 색은 프리셋 스와치 + 커스텀 color input.
- 큰 미리보기(배율 4~5): 걷는 애니메이션, 방향 회전 버튼(또는 자동 회전), "랜덤" 버튼.
- `loadProfile` 로 이전 값 복원, "입장하기" 시 `saveProfile` 후 `navigate('/office/' + mapId)`.
- 컴포넌트로 분리: `components/AvatarPreview.tsx`(canvas + requestAnimationFrame) 등.

## 3. 맵 에디터 `/editor`(새 맵), `/editor/:mapId`(편집)
- 왼쪽 팔레트: 각 TileKind(이름/아이콘), 도구: 브러시, 사각형 채우기, 페인트통(flood fill), 지우개(=floor), 스포이드. 단축키 표시.
- 중앙 캔버스: 그리드, 드래그 페인팅, 휠 줌/스페이스+드래그 팬(또는 스크롤), 호버 셀 좌표 표시, 실행 취소/다시 실행(Ctrl+Z / Ctrl+Shift+Z, 최소 50단계).
- 상단: 맵 이름, 가로/세로 크기 변경(MAP_MIN_SIZE~MAX, 기존 내용 유지), 템플릿("빈 방"=외벽+바닥+spawn 1개, "기본 오피스"=회의실·책상 포함; `editor/templates.ts` 에서 코드로 생성), 저장.
- 저장: 새 맵이면 `api.createMap` 후 `/editor/:id` 로 replace, 아니면 `updateMap`. `validateMapInput` 으로 미리 검사해 오류 표시. 저장 성공 시 "초대 링크" `${location.origin}/join/${id}` 복사 버튼 + "입장하기" 버튼.
- 타일 렌더링은 `editor/drawTiles.ts` 의 `drawTile(ctx, kind, x, y, size)` 로 — 바닥(체크 패턴), 벽(입체감), 회의실(카펫 색), 책상(나무 책상+모니터), 화분, spawn(표식). 저장 안 된 변경 시 이탈 경고.

## 4. 홈 `/`
- 히어로: 서비스 한 줄 소개("감시 대신 AI 완료 인증" 슬로건).
- 맵 목록(`api.listMaps`): 이름, 크기, 접속자 수, 버튼 [입장] → `/join/:id`, [편집] → `/editor/:id`, 삭제(확인 후).
- [새 맵 만들기] → `/editor`. 초대 링크 붙여넣기 입력 → join 으로 이동. 서버 미연결 시 친절한 오류.
