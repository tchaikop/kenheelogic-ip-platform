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
    "프로젝트 분야 일치",
    "데이터 기준일 표시",
    "모델 버전 표시",
    "필수 필드 존재",
    "근거원장 연결 확인",
  ],
};

const passedRuleValidation: RuleValidation = {
  status: "passed",
  items: [
    "JSON 스키마 유효",
    "필수 필드 존재",
    "점수 범위 0-100 정상",
    "후보 ID 중복 없음",
    "DOCX 주요 산출물 요구사항 확인",
  ],
};

const pendingAiSelfCheck: AiSelfCheck = {
  status: "warning",
  items: ["작업 대기 상태", "이전 단계 출력 필요", "실행 후 검증 항목 준비됨"],
};

const pendingRuleValidation: RuleValidation = {
  status: "warning",
  items: ["스키마 검증 준비", "산출물 경로 검증 예정", "승인 게이트 연결 예정"],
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

const artifactSets: Record<string, string[]> = {
  "stage-1-task-4": [
    "artifact-search-docx",
    "artifact-search-pdf",
    "artifact-search-json",
    "artifact-search-csv",
    "artifact-search-txt",
  ],
  "stage-1-task-6": ["artifact-policy-docx", "artifact-policy-json", "artifact-policy-csv"],
  "stage-2-task-12": ["artifact-top10-docx", "artifact-score-csv", "artifact-candidate-json"],
  "stage-3-task-23": ["artifact-rqi-docx", "artifact-spec-json", "artifact-risk-txt"],
  "stage-4-task-18": ["artifact-onepage-docx", "artifact-transfer-docx", "artifact-target-csv"],
};

const taskText: Record<
  string,
  Pick<WorkflowTask, "purpose" | "inputData" | "processingSummary" | "evidenceLedgerStatus" | "nextAction">
> = {
  "stage-1-task-4": {
    purpose: "분야, 기술수단, 규제 키워드를 조합해 특허·정책·공공발주 검색 기준을 만듭니다.",
    inputData: "사용자 입력 분야, 정책 키워드, IPC/CPC 후보, 데이터 기준일",
    processingSummary: "UAM 항공교통관리 후보 탐색을 위한 검색식과 쿼리 버전을 생성합니다.",
    evidenceLedgerStatus: "ledger-uam-20260527-query 연결",
    nextAction: "IPC/CPC 후보 생성",
  },
  "stage-1-task-6": {
    purpose: "정책문서, 국가 R&D 계획, 실증사업 공고, 공공발주 정보에서 수요 신호를 추출합니다.",
    inputData: "정책문서, R&D 계획, 실증사업 공고, 공공발주 문서",
    processingSummary: "정책·공공발주 신호 벡터와 정책-특허 불균형 후보 영역을 생성합니다.",
    evidenceLedgerStatus: "ledger-uam-20260527-policy 연결",
    nextAction: "특허밀도 산출",
  },
  "stage-2-task-12": {
    purpose: "정책 신호, 기업출원, 특허밀도, 청구항 충돌도, 한국 적용 공백을 합산해 우선순위를 계산합니다.",
    inputData: "후보 데이터 객체, 청구항 충돌도, 한국 적용 공백 벡터, 근거원장",
    processingSummary: "137개 후보 중 상위 10개 추천을 위한 priorityScore를 산출합니다.",
    evidenceLedgerStatus: "ledger-uam-20260527-score 연결",
    nextAction: "상위 10개 추천 및 사용자 승인",
  },
  "stage-3-task-23": {
    purpose: "청구항 구조, 명확성, 선행기술 비침해, 신규성·진보성 방어력을 기반으로 RQI를 계산합니다.",
    inputData: "청구항 트리, 전역 심볼 테이블, 선행기술 분석, 상세한 설명 매핑",
    processingSummary: "RQI 91 결과와 보정위험 체크포인트를 생성합니다.",
    evidenceLedgerStatus: "ledger-uam-20260527-rqi 연결",
    nextAction: "보정안 생성 또는 최종 명세서 DOCX 생성",
  },
  "stage-4-task-18": {
    purpose: "공개 가능한 정보만 사용해 기술거래·매각 제안용 1페이지 자료를 만듭니다.",
    inputData: "명세서 구조, 공개 가능 정보, NDA 필요 정보, 타깃 기업 목록",
    processingSummary: "비기밀 제안서, 기술거래 요약자료, 라이선싱/매각 패키지 초안을 생성합니다.",
    evidenceLedgerStatus: "ledger-uam-20260527-transfer 연결",
    nextAction: "최종 기술거래 패키지 다운로드",
  },
};

const fallbackTaskText = (stageId: string, name: string, status: TaskStatus) => ({
  purpose: `${name} 결과를 구조화하고 다음 작업의 입력으로 넘깁니다.`,
  inputData:
    stageId === "stage-1"
      ? "사용자 입력 분야, 정책·공공발주·기업출원 신호, 특허 문헌"
      : "이전 단계의 승인된 구조화 출력과 후보 스냅샷",
  processingSummary:
    status === "running"
      ? "현재 작업 순서와 검증 포인트를 표시합니다."
      : status === "completed"
        ? "필수 출력, 근거원장 참조, 다음 단계 입력이 준비되었습니다."
        : "대기 상태로 표시되며 처리 입력을 준비합니다.",
  evidenceLedgerStatus: status === "pending" ? "대기 중" : "ledger-uam-20260527 연결",
  nextAction: status === "approval_required" ? "사용자 승인 후 다음 단계로 이동" : "다음 작업 입력 확인",
});

const makeTask = (
  stageId: string,
  order: number,
  name: string,
  status: TaskStatus,
): WorkflowTask => {
  const id = `${stageId}-task-${order}`;
  const detail = taskText[id] ?? fallbackTaskText(stageId, name, status);

  return {
    id,
    stageId,
    order,
    name,
    status,
    ...detail,
    artifactIds: artifactSets[id] ?? [],
    aiSelfCheck: status === "pending" ? pendingAiSelfCheck : passedAiSelfCheck,
    ruleValidation: status === "pending" ? pendingRuleValidation : passedRuleValidation,
  };
};

const stage1Names = [
  "입력 수신",
  "분석 범위 확정",
  "입력 유형 판별",
  "검색식 생성",
  "IPC/CPC 후보 생성",
  "정책자료 조사",
  "공공발주 및 실증사업 조사",
  "기업출원 동향 조사",
  "국내외 특허 자료 수집",
  "특허 패밀리 정규화",
  "대표 청구항 추출",
  "특허밀도 산출",
  "5축 매트릭스 생성",
  "유망한 공백 영역 산출",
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
  "선택 후보 구조 데이터 수신",
  "청구항 트리 생성",
  "전역 심볼 테이블 생성",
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
  "선행기술 비침해도 검증",
  "신규성 방어력 검증",
  "진보성 방어력 검증",
  "등록가능성 품질지수 산출",
  "보정안 생성",
  "사용자 보정 승인",
  "추가 보정",
  "최종 명세서 DOCX 생성",
  "최종 명세서 PDF 생성",
  "명세서 구조 JSON 생성",
  "보정 및 근거 리포트 생성",
];

const stage4Names = [
  "3단계 결과 선택 또는 명세서 업로드",
  "출원 상태 입력",
  "발명명 마스킹",
  "기술분야 마스킹",
  "해결하려는 문제 마스킹",
  "해결수단 마스킹",
  "청구항 마스킹",
  "효과 마스킹",
  "권리범위 요약",
  "공개 가능 범위 평가",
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
  "NDA 전 공개 평가서 생성",
  "사용자 승인",
  "최종 기술거래 패키지 다운로드",
];

export const workflowStages: WorkflowStage[] = [
  {
    id: "stage-1",
    order: 1,
    title: "특허 공백 지도 생성",
    subtitle:
      "정책자료, 공공발주, 기업출원, 국내외 특허문헌을 비교해 정책-특허 불균형 영역을 찾습니다.",
    status: "running",
    tasks: stage1Names.map((name, index) =>
      makeTask("stage-1", index + 1, name, index < 3 ? "completed" : index === 3 ? "running" : "pending"),
    ),
  },
  {
    id: "stage-2",
    order: 2,
    title: "후보 랭킹·출원 포트폴리오",
    subtitle:
      "후보 데이터 객체를 만들고 청구항 충돌도, 한국 적용 공백, 우선순위 점수로 10/137 후보를 선별합니다.",
    status: "pending",
    tasks: stage2Names.map((name, index) => makeTask("stage-2", index + 1, name, "pending")),
  },
  {
    id: "stage-3",
    order: 3,
    title: "등록가능성 기반 명세서 생성",
    subtitle:
      "청구항 트리, 전역 심볼 테이블, RQI, 보정위험 점검으로 명세서 구조화 패키지를 만듭니다.",
    status: "pending",
    tasks: stage3Names.map((name, index) => makeTask("stage-3", index + 1, name, "pending")),
  },
  {
    id: "stage-4",
    order: 4,
    title: "기술거래·매각 자료 생성",
    subtitle:
      "명세서 또는 출원자료를 기반으로 비기밀 제안서, 기술거래 요약자료, 라이선싱/매각 패키지를 만듭니다.",
    status: "pending",
    tasks: stage4Names.map((name, index) => makeTask("stage-4", index + 1, name, "pending")),
  },
];

export const artifacts: Artifact[] = [
  { id: "artifact-search-docx", name: "검색식 리포트 DOCX", format: "DOCX", status: "mock_ready", path: "/mock/project-uam/search-query-report.docx", isMajorOutput: true },
  { id: "artifact-search-pdf", name: "검색식 리포트 PDF", format: "PDF", status: "mock_ready", path: "/mock/project-uam/search-query-report.pdf", isMajorOutput: false },
  { id: "artifact-search-json", name: "검색식 표현 데이터 JSON", format: "JSON", status: "mock_ready", path: "/mock/project-uam/search-query-report.json", isMajorOutput: false },
  { id: "artifact-search-csv", name: "검색식 후보 테이블 CSV", format: "CSV", status: "mock_ready", path: "/mock/project-uam/search-query-table.csv", isMajorOutput: false },
  { id: "artifact-search-txt", name: "검색식 리포트 TXT", format: "TXT", status: "mock_ready", path: "/mock/project-uam/search-query-report.txt", isMajorOutput: false },
  { id: "artifact-policy-docx", name: "정책 신호 요약 DOCX", format: "DOCX", status: "mock_ready", path: "/mock/project-uam/policy-signal.docx", isMajorOutput: true },
  { id: "artifact-policy-json", name: "정책 신호 벡터 JSON", format: "JSON", status: "mock_ready", path: "/mock/project-uam/policy-vector.json", isMajorOutput: false },
  { id: "artifact-policy-csv", name: "공공발주 신호 CSV", format: "CSV", status: "mock_ready", path: "/mock/project-uam/procurement-signal.csv", isMajorOutput: false },
  { id: "artifact-top10-docx", name: "후보 추천 리포트 DOCX", format: "DOCX", status: "required", path: "/mock/project-uam/top-10-candidates.docx", isMajorOutput: true },
  { id: "artifact-score-csv", name: "후보 점수표 CSV", format: "CSV", status: "planned", path: "/mock/project-uam/candidate-scores.csv", isMajorOutput: false },
  { id: "artifact-candidate-json", name: "Candidate snapshot JSON", format: "JSON", status: "mock_ready", path: "/mock/project-uam/candidate-snapshot.json", isMajorOutput: false },
  { id: "artifact-rqi-docx", name: "등록가능성 품질지수 리포트 DOCX", format: "DOCX", status: "required", path: "/mock/project-uam/rqi-report.docx", isMajorOutput: true },
  { id: "artifact-spec-json", name: "명세서 구조 JSON", format: "JSON", status: "mock_ready", path: "/mock/project-uam/spec-package.json", isMajorOutput: false },
  { id: "artifact-risk-txt", name: "보정위험 체크리스트 TXT", format: "TXT", status: "mock_ready", path: "/mock/project-uam/correction-risk.txt", isMajorOutput: false },
  { id: "artifact-transfer-docx", name: "기술거래 등록자료 DOCX", format: "DOCX", status: "required", path: "/mock/project-uam/technology-exchange-summary.docx", isMajorOutput: true },
  { id: "artifact-onepage-docx", name: "비기밀 1페이지 제안서 DOCX", format: "DOCX", status: "required", path: "/mock/project-uam/non-confidential-onepager.docx", isMajorOutput: true },
  { id: "artifact-target-csv", name: "타깃 기업 10곳 CSV", format: "CSV", status: "mock_ready", path: "/mock/project-uam/target-companies.csv", isMajorOutput: false },
];

export const candidates: Candidate[] = [
  ["UAM 항로 혼잡 예측 기반 동적 슬롯 배정", 94, "low", 91, 88, "core", true],
  ["버티포트 접근 경로 충돌 회피", 92, "medium", 89, 84, "core", true],
  ["기상 급변 감지 기반 항로 재계산", 89, "low", 86, 82, "complementary", false],
  ["소음 민감구역 회피 운항 승인 로직", 87, "medium", 90, 79, "core", false],
  ["비상 착륙 후보지 자동 우선순위화", 84, "low", 83, 81, "complementary", false],
  ["운항기관 관제 데이터 정합성 검증", 82, "medium", 78, 76, "design_around_blocking", false],
  ["배터리 잔량 기반 항로 진입 제한", 80, "high", 75, 72, "complementary", false],
  ["버티포트 지상 전파 예측 모델", 78, "medium", 81, 70, "complementary", false],
  ["고고도 통신 역할별 관제권 승계", 76, "high", 77, 74, "design_around_blocking", false],
  ["운항 이력 기반 규제 적합성 자동 기록", 74, "low", 80, 69, "design_around_blocking", false],
].map((row, index) => {
  const id = `UAM-CAND-${String(index + 1).padStart(3, "0")}`;

  return {
    id,
    rank: index + 1,
    name: row[0] as string,
    filingValueScore: row[1] as number,
    claimCollisionRisk: row[2] as Candidate["claimCollisionRisk"],
    koreanApplicationGap: row[3] as number,
    technologyTransferPotential: row[4] as number,
    type: row[5] as Candidate["type"],
    filed: row[6] as boolean,
    candidateId: id,
    technicalProblem: "도심 UAM 운항에서 관제 충돌과 정책 수요 대비 특허 공백이 발생하는 문제",
    solutionMeans: "정책 신호, 공공발주 수요, 기업출원 동향, 특허밀도를 결합한 후보 우선순위화",
    componentElements: ["운항 항로", "버티포트", "충돌 위험 점수", "규제 적합성 로그"],
    policySignalVector: "K-UAM 로드맵, 실증사업, 공역 통합 정책 신호",
    publicProcurementSignal: "공공 실증 및 관제 시스템 발주 신호",
    corporateFilingSignal: "항공 모빌리티 기업의 관련 출원 증가",
    patentDensityRisk: row[2] === "high" ? "high" : "medium",
    policyPatentImbalanceArea: "정책 수요 대비 국내 특허 밀도가 낮은 영역",
    claimCollisionScore: row[2] === "low" ? 22 : row[2] === "medium" ? 48 : 76,
    koreaApplicationGapVector: `KR-gap-${row[3]}`,
    priorityScore: row[1] as number,
    candidatePoolTotal: 137,
    currentCandidateRange: "10/137",
    dataSnapshotDate: "2026-05-27",
    scoreModelVersion: "gap-score-v0.1",
    evidenceLedgerId: `ledger-uam-20260527-${id}`,
    approvalGateStatus: index < 2 ? "filed" : "waiting",
    structuredPackageStatus: "산출물 준비",
  };
});

export const taskCatalog: Record<
  string,
  {
    stageId: string;
    title: string;
    drawerTitle: string;
    purpose: string;
    inputData: string[];
    summary: string;
    outputs: string[];
    evidenceLedgerId: string;
    approvalGateStatus: string;
    structuredPackageStatus: string;
  }
> = {
  "stage-1-task-4": {
    stageId: "stage-1",
    title: "검색식 생성",
    drawerTitle: "작업 상세 · 검색식 생성",
    purpose: taskText["stage-1-task-4"].purpose,
    inputData: ["사용자 입력 분야", "정책 키워드", "IPC/CPC 후보", "데이터 기준일"],
    summary: taskText["stage-1-task-4"].processingSummary,
    outputs: ["검색식 리포트 DOCX", "검색식 PDF", "검색식 JSON", "후보 테이블 CSV", "검색식 TXT"],
    evidenceLedgerId: "ledger-uam-20260527-query",
    approvalGateStatus: "not_required",
    structuredPackageStatus: "query-package-ready",
  },
  "stage-1-task-6": {
    stageId: "stage-1",
    title: "정책자료 조사",
    drawerTitle: "작업 상세 · 정책자료 조사",
    purpose: taskText["stage-1-task-6"].purpose,
    inputData: ["정책문서", "R&D 계획", "실증사업 공고", "공공발주 문서"],
    summary: taskText["stage-1-task-6"].processingSummary,
    outputs: ["정책 신호 요약 DOCX", "정책 신호 벡터 JSON", "공공발주 신호 CSV"],
    evidenceLedgerId: "ledger-uam-20260527-policy",
    approvalGateStatus: "not_required",
    structuredPackageStatus: "policy-vector-ready",
  },
  "stage-2-task-12": {
    stageId: "stage-2",
    title: "출원가치 점수 계산",
    drawerTitle: "작업 상세 · 출원가치 점수 계산",
    purpose: taskText["stage-2-task-12"].purpose,
    inputData: ["후보 데이터 객체", "청구항 충돌도", "한국 적용 공백 벡터", "근거원장"],
    summary: taskText["stage-2-task-12"].processingSummary,
    outputs: ["후보 추천 리포트 DOCX", "후보 점수표 CSV", "Candidate snapshot JSON"],
    evidenceLedgerId: "ledger-uam-20260527-score",
    approvalGateStatus: "waiting",
    structuredPackageStatus: "candidate-score-ready",
  },
  "stage-3-task-23": {
    stageId: "stage-3",
    title: "등록가능성 품질지수 산출",
    drawerTitle: "작업 상세 · 등록가능성 품질지수 산출",
    purpose: taskText["stage-3-task-23"].purpose,
    inputData: ["청구항 트리", "전역 심볼 테이블", "선행기술 분석", "상세한 설명 매핑"],
    summary: taskText["stage-3-task-23"].processingSummary,
    outputs: ["RQI 리포트 DOCX", "명세서 구조 JSON", "보정위험 체크리스트 TXT"],
    evidenceLedgerId: "ledger-uam-20260527-rqi",
    approvalGateStatus: "correction_review",
    structuredPackageStatus: "spec-package-ready",
  },
  "stage-4-task-18": {
    stageId: "stage-4",
    title: "비기밀 1페이지 제안서 생성",
    drawerTitle: "작업 상세 · 비기밀 1페이지 제안서 생성",
    purpose: taskText["stage-4-task-18"].purpose,
    inputData: ["명세서 구조", "공개 가능 정보", "NDA 필요 정보", "타깃 기업 목록"],
    summary: taskText["stage-4-task-18"].processingSummary,
    outputs: ["비기밀 1페이지 제안서 DOCX", "기술거래 등록자료 DOCX", "타깃 기업 CSV"],
    evidenceLedgerId: "ledger-uam-20260527-transfer",
    approvalGateStatus: "public_disclosure_approval_required",
    structuredPackageStatus: "transfer-package-ready",
  },
};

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
