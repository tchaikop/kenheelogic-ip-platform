import type {
  AiSelfCheck,
  ApprovalGate,
  Artifact,
  Candidate,
  Project,
  RuleValidation,
  TaskStatus,
  WorkflowStage,
  WorkflowTask,
} from "../types/workflow";

const passedAiSelfCheck: AiSelfCheck = {
  status: "passed",
  items: [
    "현재 단계 목적 준수",
    "프로젝트 분야 유지",
    "데이터 기준일 유지",
    "모델 버전 유지",
    "필수 필드 존재",
    "근거 원장 연결 확인",
    "승인 없는 단계 이동 없음",
    "다음 단계 입력 준비됨",
  ],
};

const passedRuleValidation: RuleValidation = {
  status: "passed",
  items: [
    "JSON 스키마 유효",
    "필수 필드 존재",
    "점수 범위 0-100 정상",
    "후보 ID 중복 없음",
    "산출물 경로 존재",
    "DOCX 출력 요구사항 확인",
    "승인 게이트 누락 없음",
  ],
};

const pendingAiSelfCheck: AiSelfCheck = {
  status: "warning",
  items: [
    "작업 대기 상태",
    "이전 단계 출력 필요",
    "실행 전 검증 항목 준비됨",
  ],
};

const pendingRuleValidation: RuleValidation = {
  status: "warning",
  items: [
    "스키마 자리표시자 준비",
    "실행 후 산출물 경로 검증 예정",
    "승인 게이트 연결 예정",
  ],
};

export const mockProject: Project = {
  id: "project-uam-gap-001",
  title: "UAM 항공교통관리 특허 공백 분석",
  field: "UAM 항공교통관리",
  currentStageId: "stage-1",
  currentTaskId: "stage-1-task-4",
  progressCurrent: 4,
  progressTotal: 91,
  lastSavedAt: "2026-05-27 16:55 KST",
  dataSnapshotDate: "2026-05-27",
  modelVersion: "gap-score-v0.1",
  promptVersion: "prompt-v0.1",
  searchQueryVersion: "query-v0.1",
};

const makeTask = (
  stageId: string,
  order: number,
  name: string,
  status: TaskStatus,
  artifactIds: string[] = [],
): WorkflowTask => ({
  id: `${stageId}-task-${order}`,
  stageId,
  order,
  name,
  status,
  purpose: `${name} 결과를 구조화하고 다음 작은 작업의 입력으로 넘깁니다.`,
  inputData:
    stageId === "stage-1"
      ? "사용자 입력: UAM 항공교통관리 분야. 데이터 기준일: 2026-05-27."
      : "이전 단계의 승인된 구조화 출력과 후보 스냅샷.",
  processingSummary:
    status === "running"
      ? "검색식 초안을 생성하고 IPC/CPC 후보와 연결 가능한 필드를 정리 중입니다."
      : status === "completed"
        ? "필수 출력, 근거 원장 참조, 다음 단계 입력이 준비되었습니다."
        : "MVP에서는 실행 대기 상태로 표시하며 실제 처리는 후속 Worker에서 담당합니다.",
  evidenceLedgerStatus:
    status === "pending" ? "대기 중" : "ledger-uam-20260527에 연결됨",
  nextAction:
    status === "approval_required"
      ? "사용자 승인 후 다음 단계로 이동"
      : "다음 작은 작업 입력 확인",
  artifactIds,
  aiSelfCheck: status === "pending" ? pendingAiSelfCheck : passedAiSelfCheck,
  ruleValidation:
    status === "pending" ? pendingRuleValidation : passedRuleValidation,
});

const stage1Names = [
  "입력 저장",
  "분석 범위 확정",
  "입력 유형 판별",
  "검색식 생성",
  "IPC/CPC 후보 생성",
  "정책자료 조사",
  "공공발주 및 실증사업 조사",
  "기업출원 동향 조사",
  "국내외 특허문헌 조사",
  "특허 패밀리 정규화",
  "대표 청구항 추출",
  "특허밀도 산출",
  "5축 매트릭스 생성",
  "저평가 공백 영역 산출",
  "특허 공백 지도 초안 생성",
  "1단계 근거 리포트 생성",
  "1단계 다운로드 생성",
];

const stage2Names = [
  "후보군 생성",
  "후보 중복 제거",
  "후보 ID 부여",
  "점수 산출 준비",
  "정책 신호 점수 계산",
  "공공발주 점수 계산",
  "기업출원 점수 계산",
  "특허밀도 위험 점수 계산",
  "청구항 충돌 위험 점수 계산",
  "한국 적용 공백 점수 계산",
  "기술거래 가능성 점수 계산",
  "출원가치 점수 계산",
  "상위 10개 추천",
  "핵심 후보 분류",
  "보완 후보 분류",
  "우회 차단 후보 분류",
  "예상 수요기관 및 기업 리스트 생성",
  "후보별 근거 리포트 생성",
  "AI 자기점검",
  "사용자 승인 대기",
];

const stage3Names = [
  "선택 후보 구조화 데이터 수신",
  "청구항 트리 생성",
  "전역 용어 테이블 생성",
  "기술문제 정의",
  "해결수단 정의",
  "구성요소 정의",
  "독립항 초안 생성",
  "종속항 초안 생성",
  "청구항 명확성 검증",
  "기술분야 작성",
  "배경기술 작성",
  "해결하고자 하는 과제 작성",
  "과제의 해결수단 작성",
  "발명의 효과 작성",
  "도면의 간단한 설명 작성",
  "발명의 구체적 내용 작성",
  "실시예 작성",
  "용어 및 도면부호 동기화",
  "상세한 설명 뒷받침도 검증",
  "선행기술 비충돌도 검증",
  "신규성 방어력 검증",
  "진보성 방어력 검증",
  "등록가능성 지수 산출",
  "보정안 생성",
  "사용자 보정 승인",
  "재귀 보정",
  "최종 명세서 DOCX 생성",
  "최종 명세서 PDF 생성",
  "명세서 구조 JSON 생성",
  "보정 및 근거 리포트 생성",
];

const stage4Names = [
  "3단계 결과 선택 또는 명세서 업로드",
  "출원 상태 입력",
  "발명의 명칭 파싱",
  "기술분야 파싱",
  "해결하려는 문제 파싱",
  "해결수단 파싱",
  "청구항 파싱",
  "효과 파싱",
  "권리범위 요약",
  "공개 가능 범위 점검",
  "공개 가능 정보 분류",
  "NDA 필요 정보 분류",
  "공개용 기술요약서 생성",
  "기술거래 등록 요약 생성",
  "타깃 기업 리스트 생성",
  "상위 10개 기업 선정",
  "기업별 제안 포인트 생성",
  "비기밀 1페이지 제안서 생성",
  "첫 접촉 이메일 초안 생성",
  "라이선싱 제안서 생성",
  "양도 제안서 생성",
  "NDA 전 공개 점검표 생성",
  "사용자 승인",
  "최종 기술거래 패키지 다운로드",
];

export const workflowStages: WorkflowStage[] = [
  {
    id: "stage-1",
    order: 1,
    title: "특허 공백 지도 생성",
    subtitle:
      "정책자료, 공공발주, 기업출원, 국내외 특허문헌을 분석해 저평가 특허 공백 영역을 찾습니다.",
    status: "running",
    tasks: stage1Names.map((name, index) =>
      makeTask(
        "stage-1",
        index + 1,
        name,
        index < 3 ? "completed" : index === 3 ? "running" : "pending",
        index === 3
          ? [
              "artifact-search-docx",
              "artifact-search-pdf",
              "artifact-search-json",
              "artifact-search-csv",
              "artifact-search-txt",
            ]
          : [],
      ),
    ),
  },
  {
    id: "stage-2",
    order: 2,
    title: "후보 랭킹 및 출원 포트폴리오",
    subtitle:
      "전체 후보군 중 출원가치 점수가 높은 후보 10개를 추천하고 핵심, 보완, 우회차단 후보로 분류합니다.",
    status: "pending",
    tasks: stage2Names.map((name, index) =>
      makeTask("stage-2", index + 1, name, "pending"),
    ),
  },
  {
    id: "stage-3",
    order: 3,
    title: "등록가능성 지수 기반 명세서 생성",
    subtitle:
      "청구항 트리, 전역 용어 테이블, 섹션별 작성과 RQI 검증으로 최종 명세서를 생성합니다.",
    status: "pending",
    tasks: stage3Names.map((name, index) =>
      makeTask("stage-3", index + 1, name, "pending"),
    ),
  },
  {
    id: "stage-4",
    order: 4,
    title: "기술거래 및 사업개발 자료 생성",
    subtitle:
      "생성된 명세서 또는 업로드 명세서로 기술거래 등록자료, 비기밀 제안서, 기업 리스트를 생성합니다.",
    status: "pending",
    tasks: stage4Names.map((name, index) =>
      makeTask("stage-4", index + 1, name, "pending"),
    ),
  },
];

export const artifacts: Artifact[] = [
  {
    id: "artifact-search-docx",
    name: "검색식 리포트 DOCX",
    format: "DOCX",
    status: "mock_ready",
    path: "/mock/project-uam/search-query-report.docx",
    isMajorOutput: true,
  },
  {
    id: "artifact-search-txt",
    name: "검색식 리포트 TXT",
    format: "TXT",
    status: "mock_ready",
    path: "/mock/project-uam/search-query-report.txt",
    isMajorOutput: false,
  },
  {
    id: "artifact-search-pdf",
    name: "검색식 리포트 PDF",
    format: "PDF",
    status: "mock_ready",
    path: "/mock/project-uam/search-query-report.pdf",
    isMajorOutput: false,
  },
  {
    id: "artifact-search-json",
    name: "검색식 재현 데이터 JSON",
    format: "JSON",
    status: "mock_ready",
    path: "/mock/project-uam/search-query-report.json",
    isMajorOutput: false,
  },
  {
    id: "artifact-search-csv",
    name: "검색식 후보 테이블 CSV",
    format: "CSV",
    status: "mock_ready",
    path: "/mock/project-uam/search-query-table.csv",
    isMajorOutput: false,
  },
  {
    id: "artifact-ipc-csv",
    name: "IPC/CPC 후보표 CSV",
    format: "CSV",
    status: "planned",
    path: "/mock/project-uam/ipc-cpc-candidates.csv",
    isMajorOutput: false,
  },
  {
    id: "artifact-matrix-docx",
    name: "5축 매트릭스 DOCX",
    format: "DOCX",
    status: "required",
    path: "/mock/project-uam/five-axis-matrix.docx",
    isMajorOutput: true,
  },
  {
    id: "artifact-top10-docx",
    name: "후보 추천 리포트 DOCX",
    format: "DOCX",
    status: "required",
    path: "/mock/project-uam/top-10-candidates.docx",
    isMajorOutput: true,
  },
  {
    id: "artifact-score-csv",
    name: "후보 점수표 CSV",
    format: "CSV",
    status: "planned",
    path: "/mock/project-uam/candidate-scores.csv",
    isMajorOutput: false,
  },
  {
    id: "artifact-rqi-docx",
    name: "등록가능성 지수 리포트 DOCX",
    format: "DOCX",
    status: "required",
    path: "/mock/project-uam/rqi-report.docx",
    isMajorOutput: true,
  },
  {
    id: "artifact-spec-docx",
    name: "최종 명세서 DOCX",
    format: "DOCX",
    status: "required",
    path: "/mock/project-uam/final-specification.docx",
    isMajorOutput: true,
  },
  {
    id: "artifact-transfer-docx",
    name: "기술거래 등록자료 DOCX",
    format: "DOCX",
    status: "required",
    path: "/mock/project-uam/technology-exchange-summary.docx",
    isMajorOutput: true,
  },
  {
    id: "artifact-onepage-docx",
    name: "비기밀 1페이지 제안서 DOCX",
    format: "DOCX",
    status: "required",
    path: "/mock/project-uam/non-confidential-onepager.docx",
    isMajorOutput: true,
  },
];

export const candidates: Candidate[] = [
  ["UAM 회랑 혼잡 예측 기반 동적 슬롯 배정", 94, "low", 91, 88, "core", true],
  ["도심 버티포트 접근 경로 충돌 회피", 92, "medium", 89, 84, "core", true],
  ["기상 급변 감지 기반 항로 재계획", 89, "low", 86, 82, "complementary", false],
  ["소음 민감구역 회피형 운항 승인 로직", 87, "medium", 90, 79, "core", false],
  ["비상 착륙 후보지 자동 우선순위화", 84, "low", 83, 81, "complementary", false],
  ["다기관 관제 데이터 정합성 검증", 82, "medium", 78, 76, "design_around_blocking", false],
  ["배터리 잔량 기반 회랑 진입 제한", 80, "high", 75, 72, "complementary", false],
  ["버티포트 지연 전파 예측 모델", 78, "medium", 81, 70, "complementary", false],
  ["저고도 통신 장애시 관제권 이관", 76, "high", 77, 74, "design_around_blocking", false],
  ["운항 이력 기반 규제 적합성 자동 기록", 74, "low", 80, 69, "design_around_blocking", false],
].map((row, index) => ({
  id: `UAM-CAND-${String(index + 1).padStart(3, "0")}`,
  rank: index + 1,
  name: row[0] as string,
  filingValueScore: row[1] as number,
  claimCollisionRisk: row[2] as Candidate["claimCollisionRisk"],
  koreanApplicationGap: row[3] as number,
  technologyTransferPotential: row[4] as number,
  type: row[5] as Candidate["type"],
  filed: row[6] as boolean,
}));

export const approvalGates: ApprovalGate[] = [
  {
    id: "approval-stage-2",
    label: "명세서 생성 후보 승인",
    status: "waiting",
    requiredForStageId: "stage-2",
    actions: ["명세서 생성 승인", "보류", "재분석 요청", "다운로드 후 교차검토"],
  },
  {
    id: "approval-stage-3",
    label: "RQI 90 미만 조건부 출력 승인",
    status: "not_required",
    requiredForStageId: "stage-3",
    actions: ["보정 승인", "후보 전략 재검토"],
  },
  {
    id: "approval-stage-4",
    label: "공개/기술거래 패키지 생성 승인",
    status: "not_required",
    requiredForStageId: "stage-4",
    actions: ["공개자료 생성 승인", "NDA 검토 후 진행"],
  },
];
