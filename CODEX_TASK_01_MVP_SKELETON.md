# CODEX TASK 01 - MVP Skeleton

## Objective

Build the first MVP skeleton of the Kenheelogic IP Platform.

This task is not to build the full AI engine yet.

This task is to create the visible workflow structure that proves the platform concept:

- Central GPT-style chat router
- Four-stage IP workflow board
- Small task buttons for every stage
- Active task glow effect
- Task detail panel
- Mock project state
- Mock candidate list
- Mock AI self-check result
- Mock rule-based validation result
- Mock download artifact list
- Supabase-ready data structure placeholders

The implementation must follow `PROJECT_SPEC.md`.

## Product Position

This platform is a subordinate professional IP workspace connected from the Kenheelogic premium area.

Do not build:

- Membership system
- Payment system
- General chatbot
- Public community
- General document generator

The platform must focus only on:

1. Patent gap map analysis
2. Patent candidate ranking and filing portfolio
3. Registration-quality-based patent specification generation
4. Technology transfer, licensing, sale, and business development package

## Tech Stack

Use a lightweight frontend-first implementation.

Recommended:

- Vite
- React
- TypeScript
- Tailwind CSS

Do not add backend processing yet.

Do not connect OpenAI API yet.

Do not connect Supabase yet.

Create mock data structures that can later be replaced by Supabase data.

## Required Pages / UI

Create one main workspace page.

The page must include:

1. Header
2. Central chat router
3. Four-stage workflow board
4. Small task button grid
5. Task detail panel
6. Project status bar
7. Download artifacts panel
8. AI self-check panel
9. Rule-based validation panel
10. Approval action panel

## Visual Direction

The design must feel like a premium deep-tech IP control room.

Style keywords:

- Dark futuristic interface
- Professional
- Patent/IP strategy
- AI R&D
- Clear status visibility
- No cartoonish design
- No generic SaaS template feeling

Use:

- Dark background
- Subtle glow
- Rounded panels
- Small status badges
- Clear active step highlight
- Clean Korean UI labels

## Main Header

The header must show:

- 캔히로직 IP 플랫폼
- 특허망 분석 · 명세서 생성 · 기술거래 자동화 작업실
- Status: MVP Skeleton
- Current project: UAM 항공관제 특허 공백 분석

## Central Chat Router

Create a GPT-style chat input panel in the center or upper center.

Initial assistant message:

"오늘은 어떤 분야에서 특허 출원을 생각하고 계신가요?
구체적인 아이디어가 있다면 그대로 입력해 주세요.
아직 정해진 아이디어가 없다면, 제가 정책·공공발주·기업출원 신호와 특허밀도를 분석해 특허 공백 후보를 먼저 선별하겠습니다."

Add sample quick buttons:

- 아직 아이디어 없음
- UAM 항공관제 분야
- 구체 아이디어 있음
- 이미 출원한 명세서 업로드

For this MVP, clicking the buttons only updates the mock mode text.

No real AI call is required.

## Four Main Stage Cards

Create four large stage cards.

### Stage 1

Title:

특허 공백 지도 생성

Subtitle:

정책자료, 공공발주, 기업출원, 국내외 특허문헌을 분석해 특허밀도 저평가 영역을 찾습니다.

### Stage 2

Title:

후보 랭킹·출원 포트폴리오

Subtitle:

전체 후보군 중 출원가치 점수가 높은 후보 10개를 추천하고 핵심·보완·우회차단 후보로 분류합니다.

### Stage 3

Title:

등록가능성 품질지수 기반 명세서 생성

Subtitle:

청구항 트리, 전역 심볼 테이블, 섹션별 작성, 등록가능성 품질지수 RQI를 통해 최종 명세서를 생성합니다.

### Stage 4

Title:

기술거래·매각 자료 생성

Subtitle:

생성된 명세서 또는 업로드한 출원 명세서를 바탕으로 기술거래소 등록자료, 비기밀 제안서, 기업 리스트를 생성합니다.

## Stage Status

Each stage must support status:

- pending
- running
- completed
- approval_required
- failed

For MVP mock state:

- Stage 1: running
- Stage 2: pending
- Stage 3: pending
- Stage 4: pending

The running stage must have a visible glow effect.

## Small Task Buttons

Each stage must show small task buttons.

Each button must be clickable.

Clicking a button updates the task detail panel.

### Stage 1 Small Tasks

1. 입력 저장
2. 분석 범위 확정
3. 입력 유형 판별
4. 검색식 생성
5. IPC/CPC 후보 생성
6. 정책자료 조사
7. 공공발주·실증사업 조사
8. 기업출원 동향 조사
9. 국내외 특허문헌 조사
10. 특허 패밀리 정규화
11. 대표 청구항 추출
12. 특허밀도 산출
13. 5축 매트릭스 생성
14. 저평가 공백 영역 산출
15. 특허 공백 지도 초안 생성
16. 1단계 근거 리포트 생성
17. 1단계 다운로드 생성

### Stage 2 Small Tasks

1. 후보군 생성
2. 후보 중복 제거
3. 후보 ID 부여
4. 점수 산출 준비
5. 정책 신호 점수 계산
6. 공공발주 점수 계산
7. 기업출원 점수 계산
8. 특허밀도 위험 점수 계산
9. 청구항 충돌 위험 점수 계산
10. 한국 적용 공백 점수 계산
11. 기술거래 가능성 점수 계산
12. 출원가치 점수 계산
13. 상위 10개 추천
14. 핵심 후보 분류
15. 보완 후보 분류
16. 우회 차단 후보 분류
17. 예상 수요기관·기업 리스트 생성
18. 후보별 근거 리포트 생성
19. AI 자기점검
20. 사용자 승인 대기

### Stage 3 Small Tasks

1. 선택 후보 구조화 데이터 수신
2. 청구항 트리 생성
3. 전역 심볼 테이블 생성
4. 기술문제 정의
5. 해결수단 정의
6. 구성요소 정의
7. 독립항 초안 생성
8. 종속항 초안 생성
9. 청구항 명확성 검사
10. 기술분야 작성
11. 배경기술 작성
12. 해결하고자 하는 과제 작성
13. 과제의 해결수단 작성
14. 발명의 효과 작성
15. 도면의 간단한 설명 작성
16. 발명의 구체적 내용 작성
17. 실시예 작성
18. 용어·도면부호 동기화
19. 상세한 설명 뒷받침도 검사
20. 선행기술 비충돌도 검사
21. 신규성 방어력 검사
22. 진보성 방어력 검사
23. 등록가능성 품질지수 산출
24. 보정안 생성
25. 사용자 보정 승인
26. 재귀 보정
27. 최종 명세서 DOCX 생성
28. 최종 명세서 PDF 생성
29. 명세서 구조 JSON 생성
30. 보정·근거 리포트 생성

### Stage 4 Small Tasks

1. 3단계 결과 선택 또는 명세서 업로드
2. 출원 상태 입력
3. 발명의 명칭 파싱
4. 기술분야 파싱
5. 해결하려는 문제 파싱
6. 해결수단 파싱
7. 청구항 파싱
8. 효과 파싱
9. 권리범위 요약
10. 공개 가능 범위 점검
11. 공개 가능 정보 분류
12. NDA 필요 정보 분류
13. 공개형 기술요약서 생성
14. 기술거래소 등록 요약 생성
15. 타깃 기업 리스트 생성
16. 상위 10개 기업 선정
17. 기업별 제안 포인트 생성
18. 비기밀 1페이지 제안서 생성
19. 첫 접촉 이메일 초안 생성
20. 라이선싱 제안서 생성
21. 양도 제안서 생성
22. NDA 전 공개 점검표 생성
23. 사용자 승인
24. 최종 기술거래 패키지 다운로드

## Task Button Status

For MVP mock state, use mixed statuses.

Example:

Stage 1:
- 입력 저장: completed
- 분석 범위 확정: completed
- 입력 유형 판별: completed
- 검색식 생성: running
- remaining tasks: pending

Stage 2, 3, 4:
- all pending

Status UI:

- pending: muted gray
- running: glowing border
- completed: check icon
- approval_required: yellow highlight
- failed: red warning

## Task Detail Panel

When a user clicks any small task button, show the task detail panel.

The panel must include:

- 작업명
- 단계
- 상태
- 작업 목적
- 입력 데이터
- 처리 요약
- AI 자기점검 결과
- 규칙 기반 검증 결과
- 근거원장 연결 상태
- 다운로드 가능한 산출물
- 다음 작업

Use mock content for now.

## AI Self-Check Panel

Show visible AI self-check.

Example:

상태: 통과

검증 항목:

- 현재 단계 목적 준수
- 프로젝트 분야 유지
- 데이터 기준일 유지
- 점수모델 버전 유지
- 필수 필드 존재
- 근거원장 연결 확인
- 승인 없는 단계 이동 없음
- 다음 단계 입력값 준비됨

## Rule-Based Validation Panel

Show visible rule validation.

Example:

상태: 통과

검증 항목:

- JSON 스키마 유효
- 필수 필드 존재
- 점수 범위 정상
- 후보 ID 중복 없음
- 산출물 경로 존재
- DOCX 출력 요구사항 확인
- 승인 게이트 누락 없음

## Download Artifact Panel

Show mock downloadable artifacts.

Use disabled or mock buttons.

Example artifacts:

- 검색식 리포트 DOCX
- 검색식 리포트 TXT
- IPC/CPC 후보표 CSV
- 5축 매트릭스 DOCX
- 후보 추천 리포트 DOCX
- 후보 점수표 CSV
- 등록가능성 품질지수 리포트 DOCX
- 최종 명세서 DOCX
- 기술거래소 등록자료 DOCX
- 비기밀 1페이지 제안서 DOCX

The UI must clearly show that DOCX is mandatory for major outputs.

## Mock Candidate List

Add a mock Stage 2 preview panel.

Use UAM example.

Show:

- 전체 후보군: 137개
- 현재 추천: 10/137
- 출원 완료 표시: 2개
- 남은 후보: 8개

Mock candidate columns:

- 순위
- 후보명
- 출원가치 점수
- 청구항 충돌 위험
- 한국 적용 공백
- 기술거래 가능성
- 분류

Candidate types:

- 핵심 후보
- 보완 후보
- 우회 차단 후보

## Project Status Bar

Always show:

- 프로젝트명
- 현재 단계
- 현재 작업
- 진행률
- 마지막 저장 시각
- 데이터 기준일
- 점수모델 버전
- 프롬프트 버전
- 검색식 버전

Use mock values:

- Project: UAM 항공관제 특허 공백 분석
- Current stage: Stage 1
- Current task: 검색식 생성
- Progress: 4 / 91
- Data snapshot date: 2026-05-27
- Model version: gap-score-v0.1
- Prompt version: prompt-v0.1
- Search query version: query-v0.1

## Data Structure Placeholders

Create TypeScript types or interfaces for:

- Project
- WorkflowStage
- WorkflowTask
- TaskStatus
- EvidenceLedgerEntry
- Artifact
- Candidate
- AiSelfCheck
- RuleValidation
- ApprovalGate

These should be placed in a logical file such as:

`src/types/workflow.ts`

## Suggested File Structure

Create a clean structure such as:

src/
  App.tsx
  main.tsx
  index.css
  types/
    workflow.ts
  data/
    mockWorkflow.ts
  components/
    Header.tsx
    ChatRouter.tsx
    ProjectStatusBar.tsx
    StageBoard.tsx
    StageCard.tsx
    TaskButton.tsx
    TaskDetailPanel.tsx
    AiSelfCheckPanel.tsx
    RuleValidationPanel.tsx
    DownloadArtifactsPanel.tsx
    CandidatePreviewPanel.tsx
    ApprovalPanel.tsx

## Acceptance Criteria

The task is complete when:

1. The app runs locally.
2. The main workspace page renders.
3. The chat router is visible.
4. Four stage cards are visible.
5. Stage 1 is visibly running.
6. Small task buttons are visible.
7. Running task has glow effect.
8. Clicking a task updates the detail panel.
9. AI self-check panel is visible.
10. Rule validation panel is visible.
11. Download artifact panel is visible.
12. Candidate preview shows 10/137 structure.
13. DOCX appears as a major output format.
14. TypeScript types exist for workflow data.
15. No backend/API/Supabase/OpenAI integration is required yet.
16. The implementation does not add membership or payment features.
17. The implementation follows PROJECT_SPEC.md.

## Important Constraint

Do not overbuild.

This is only the first MVP skeleton.

The goal is not to complete the platform.

The goal is to create the visible workflow control room that prevents black-box AI behavior.
