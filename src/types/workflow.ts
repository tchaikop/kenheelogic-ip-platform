export type TaskStatus =
  | "pending"
  | "running"
  | "completed"
  | "approval_required"
  | "failed"
  | "download_ready";

export interface Project {
  id: string;
  title: string;
  field: string;
  currentStageId: string;
  currentTaskId: string;
  progressCurrent: number;
  progressTotal: number;
  lastSavedAt: string;
  dataSnapshotDate: string;
  modelVersion: string;
  promptVersion: string;
  searchQueryVersion: string;
}

export interface WorkflowStage {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  status: TaskStatus;
  tasks: WorkflowTask[];
}

export interface WorkflowTask {
  id: string;
  stageId: string;
  order: number;
  name: string;
  status: TaskStatus;
  purpose: string;
  inputData: string;
  processingSummary: string;
  evidenceLedgerStatus: string;
  nextAction: string;
  artifactIds: string[];
  aiSelfCheck: AiSelfCheck;
  ruleValidation: RuleValidation;
}

export interface EvidenceLedgerEntry {
  id: string;
  projectId: string;
  candidateId?: string;
  phase: string;
  step: string;
  sourceType: string;
  sourceTitle: string;
  sourceReference: string;
  dataSnapshotDate: string;
  modelVersion: string;
  promptVersion: string;
  searchQueryVersion: string;
  reason: string;
  createdAt: string;
}

export interface Artifact {
  id: string;
  name: string;
  format: "DOCX" | "PDF" | "JSON" | "CSV" | "TXT" | "ZIP";
  status: "mock_ready" | "planned" | "required";
  path: string;
  isMajorOutput: boolean;
}

export interface Candidate {
  id: string;
  rank: number;
  name: string;
  filingValueScore: number;
  claimCollisionRisk: "low" | "medium" | "high";
  koreanApplicationGap: number;
  technologyTransferPotential: number;
  type: "core" | "complementary" | "design_around_blocking";
  filed: boolean;
  candidateId?: string;
  technicalProblem?: string;
  solutionMeans?: string;
  componentElements?: string[];
  policySignalVector?: string;
  publicProcurementSignal?: string;
  corporateFilingSignal?: string;
  patentDensityRisk?: string;
  policyPatentImbalanceArea?: string;
  claimCollisionScore?: number;
  koreaApplicationGapVector?: string;
  priorityScore?: number;
  candidatePoolTotal?: number;
  currentCandidateRange?: string;
  dataSnapshotDate?: string;
  scoreModelVersion?: string;
  evidenceLedgerId?: string;
  approvalGateStatus?: string;
  structuredPackageStatus?: string;
}

export interface AiSelfCheck {
  status: "passed" | "warning" | "failed";
  items: string[];
}

export interface RuleValidation {
  status: "passed" | "warning" | "failed";
  items: string[];
}

export interface ApprovalGate {
  id: string;
  label: string;
  status: "not_required" | "waiting" | "approved" | "held";
  requiredForStageId: string;
  actions: string[];
}
