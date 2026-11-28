# office-client — Claude 작업 안내

이 저장소는 **AI 업무 메타버스 오피스**(해커톤 프로젝트)를 구성하는 저장소 중 하나다.
작업 방식은 아래에서 불러오는 오케스트레이션 가이드를 따른다.

@docs/orchestration.md

---

## 이 저장소

Vite + React 18 + TypeScript + Phaser 3 웹 클라이언트. 홈, 아바타 커스터마이징, 맵 에디터, 2D 오피스(멀티플레이)를 담당한다. 계약은 `@office/shared` 를 따른다.

전체 구성(저장소 3개):
| 저장소 | 역할 |
|---|---|
| `office-shared` | 인터페이스 계약 (`@office/shared`) |
| `office-server` | Express + Socket.io 백엔드 |
| `office-client` | React + Phaser 웹 클라이언트 |

> 실제 저장소 이름이 다르면 `gh repo view --json nameWithOwner` 로 확인하고 그 이름을 쓴다.

## 구조
```
src/
├─ main.tsx                # 라우트 (페이지 지연 로딩)
├─ lib/                    # api.ts (REST), profile.ts (localStorage)
├─ pages/                  # HomePage · JoinPage · EditorPage · OfficePage
├─ components/             # 공용 UI (AvatarPreview, AvatarCustomizer …)
├─ avatar/                 # 코드로 그리는 픽셀 아바타 (renderAvatar.ts 가 공개 API)
├─ editor/                 # 맵 에디터 (상태·도구·히스토리·회전·컴포넌트)
└─ game/                   # Phaser 씬, 이동/충돌/구역, 네트워크, HUD
```

## 현재 구현 상태
- 완료: 홈(맵 목록·초대 링크), 아바타 커스터마이징(/join), 맵 에디터(도구 5종 + 회전, 실행 취소, 템플릿, 저장·초대 링크), 오피스(/office: 이동·충돌·보간·구역·HUD, map:updated 반영, map:deleted 오버레이, 끊김 시 자동 재-join)
- 남음(기획서 기준): 지시창·체크리스트 UI, 메신저 캐릭터 길찾기(easystar.js), 업무 카드·파일 미리보기, 화면 공유 완료 인증, 카메라 자리 감지(MediaPipe)·동의 UI, 회의실 LiveKit, 직급별 대시보드(Recharts)
- 알려진 제한: 에디터 뒤로가기 미저장 경고 없음, 재접속 시 spawn 복귀, 에디터·게임 타일 그리기 코드 중복, 작은 맵이 화면 가운데 정렬 안 됨

Issue를 만들기 전에 위 "완료" 항목과 겹치지 않는지 코드로 확인한다.

## 이 저장소의 에이전트 구성
- **Frontend Agent**가 주 담당. 영역이 넓으면 둘로 나눠 병렬로 띄운다:
  - `frontend-ui`: `pages/`(Office 제외) · `components/` · `avatar/` · `editor/` · `styles.css`
  - `frontend-game`: `pages/OfficePage.tsx` · `game/`
- Architect Agent: 새 화면 흐름, 상태 관리, 계약 변경이 필요한 Issue에서 먼저 설계
- QA Agent: 타입 검사·빌드 + headless 브라우저로 실제 흐름 확인(서버를 임시 포트로 띄워서)
- Code Review Agent: 렌더 성능(Phaser 루프), 메모리 해제(StrictMode), 접근성

## 저장소 경계
- 이 저장소: 화면 코드(`src/**`), 클라이언트 설정.
- `@office/shared` 계약을 바꿔야 하면 **이 저장소에서 고치지 않는다.** shared 저장소 Issue를 의존성으로 건다.
- 서버 API/소켓 이벤트가 새로 필요하면 server 저장소 Issue로 넘기고, 그동안은 고정 JSON 목업으로 개발한다(기획서 협업 원칙).
- 외부 이미지 에셋 없이 캔버스/Phaser Graphics로 그린다. API 키를 클라이언트 코드에 넣지 않는다.

## shared 가져오는 방식
세 저장소는 같은 부모 폴더(`hackathon/`) 아래 `shared/` `server/` `client/` 라는 이름으로 나란히 clone 되어 있다. server·client는 `package.json` 의 `"@office/shared": "file:../shared"` 로 계약을 가져온다. 계약을 최신으로 받으려면 `cd ../shared && git pull` 후 `npm install` 을 다시 실행한다. 옆 저장소(`../shared` 등)는 **읽기만** 하고, 고칠 일이 있으면 그 저장소의 Issue로 만든다.

## 검증 명령
```bash
npm install
npm run typecheck   # 타입 검사
npm run build       # 프로덕션 빌드 (끝나면 dist/ 삭제)
# 실제 흐름 확인: server 를 임시 포트로 띄우고 API_URL=http://localhost:<포트> PORT=<포트> npm run dev
# 사용 중인 3001/5173 포트는 건드리지 않는다
```
테스트 프레임워크(vitest 등)가 아직 없다. 새 테스트가 필요하면 기존 방식(server 저장소는 `src/scripts/smoke.ts` 확장, 순수 함수는 `tsx` 로 실행되는 확인 스크립트)을 따르거나, 프레임워크 도입을 별도 Issue로 만든다.
CI(GitHub Actions)도 아직 없다 — 병합 조건의 "CI 통과"는 위 명령의 로컬 실행 결과로 대신하고 PR에 그렇게 적는다.

## 커밋 / 브랜치
- 브랜치: `feature/<이슈번호>-<slug>`, `fix/<이슈번호>-<slug>`
- 커밋: Conventional Commits, scope: `client`, `ui`, `editor`, `avatar`, `game`, `hud`
- 식별자는 영어, 주석·UI 문구·Issue·PR은 한국어
- 파일 하나에 관심사 하나, 250줄 안팎. 파일 맨 위에 역할 주석.

## 참고 문서
- 개발기획서: `docs/development-plan.md` (요구사항의 기준)
- Issue 형식: `.github/ISSUE_TEMPLATE/task.md` / PR 형식: `.github/pull_request_template.md`
- 슬래시 명령: `.claude/commands/` (`/analyze` `/issues` `/issues-list` `/select` `/execute` `/status` `/review` `/merge` `/next`)
