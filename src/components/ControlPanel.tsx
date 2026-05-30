import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Bot,
  ShieldCheck,
  X,
} from "lucide-react";
import type { Artifact, Candidate, Project, WorkflowStage, WorkflowTask } from "../types/workflow";
import { OpenKitchenModal } from "./OpenKitchenModal";
import { statusClass, statusLabel } from "./statusStyles";

type PanelTab = "detail" | "aiCheck" | "ruleCheck" | "download";

type TaskLifecycle =
  | "idle"
  | "opened"
  | "detail"
  | "internalProcess"
  | "waitingUser"
  | "aiSelfCheck"
  | "ruleCheck"
  | "downloadReady"
  | "completed";

type TraceStatus = "pending" | "running" | "completed" | "blocked";

type AgentTraceStep = {
  id: string;
  label: string;
  status: TraceStatus;
  description: string;
  source?: string;
  query?: string;
  resultCount?: number;
  tableRows?: Record<string, string | number>[];
  formula?: string;
  output?: string;
};

type OutputTable = {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
};

type FormulaBlock = {
  title: string;
  expression: string;
  result: string;
};

type InternalProcessStatus = "pending" | "running" | "completed" | "waiting_user" | "blocked";

type InternalProcessStep = {
  id: string;
  title: string;
  purpose: string;
  status: InternalProcessStatus;
  detail: string;
  visibleWork?: string[];
  tables?: OutputTable[];
  formulas?: FormulaBlock[];
  needsUserInput?: boolean;
  userQuestion?: string;
  userOptions?: string[];
  scriptedAnswer?: string;
  outputSummary?: string;
};

type TaskCatalogItem = {
  id: string;
  stageId: string;
  order: number;
  label: string;
  title: string;
  purpose: string;
  patentLogic: string;
  inputData: string[];
  processSteps: string[];
  outputData: string[];
  evidenceFields: string[];
  aiSelfCheck: string[];
  ruleValidation: string[];
  agentTrace: AgentTraceStep[];
  outputTables: OutputTable[];
  formulas: FormulaBlock[];
  internalSteps: InternalProcessStep[];
  evidenceLedgerId: string;
  nextAction: string;
};

type InteractionPrompt = {
  taskId: string;
  subProcessId: string;
  question: string;
  options: string[];
  selectedAnswer: string;
};

type ActiveQuestionPrompt = {
  taskId: string;
  internalStepId: string;
  taskTitle: string;
  internalStepTitle: string;
  question: string;
  status: "waiting" | "answered";
  answer?: string;
  scriptedAnswer?: string;
};

type QuestionPromptRequest = {
  taskId: string;
  internalStepId: string;
  taskTitle: string;
  internalStepTitle: string;
  question: string;
  scriptedAnswer?: string;
};

interface LegacyTaskDetail {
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

interface MockDownloadArtifact {
  label: string;
  filename: string;
  mimeType: string;
  content: string;
  kind: "docx" | "pdf" | "json" | "csv";
  enabled: boolean;
}

interface ControlPanelProps {
  stage: WorkflowStage;
  task: WorkflowTask;
  taskDetail?: LegacyTaskDetail;
  project: Project;
  artifacts: Artifact[];
  candidates: Candidate[];
  drawerOpen: boolean;
  autoCycle?: boolean;
  captureMode?: boolean;
  activeQuestionPrompt?: ActiveQuestionPrompt | null;
  questionAnswers?: Record<string, string>;
  onQuestionPrompt?: (prompt: QuestionPromptRequest) => void;
  onClose: () => void;
}

const tabs: Array<{ id: PanelTab; label: string }> = [
  { id: "detail", label: "작업 상세" },
  { id: "aiCheck", label: "AI 자기점검" },
  { id: "ruleCheck", label: "규칙 기반 검증" },
  { id: "download", label: "다운로드" },
];

export function ControlPanel({
  stage,
  task,
  taskDetail,
  project,
  artifacts,
  candidates,
  drawerOpen,
  autoCycle = false,
  captureMode = false,
  activeQuestionPrompt = null,
  questionAnswers = {},
  onQuestionPrompt,
  onClose,
}: ControlPanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>("detail");
  const [taskPhase, setTaskPhase] = useState<PanelTab>("detail");
  const [traceCursor, setTraceCursor] = useState(0);
  const [selectedInternalStepId, setSelectedInternalStepId] = useState<string | null>(null);
  const [activeOpenKitchenStepId, setActiveOpenKitchenStepId] = useState<string | null>(null);
  const [activeInteractionPrompt, setActiveInteractionPrompt] = useState<InteractionPrompt | null>(null);

  const taskArtifacts = useMemo(
    () => artifacts.filter((artifact) => task.artifactIds.includes(artifact.id)),
    [artifacts, task.artifactIds],
  );
  const catalogItem = useMemo(
    () => buildTaskCatalogItem(stage, task, taskDetail),
    [stage, task, taskDetail],
  );
  const questionForThisTask =
    activeQuestionPrompt?.taskId === task.id ? activeQuestionPrompt : null;
  const questionWaiting = questionForThisTask?.status === "waiting";
  const openKitchenStep =
    activeOpenKitchenStepId
      ? catalogItem.internalSteps.find((step) => step.id === activeOpenKitchenStepId) ?? null
      : null;
  const openKitchenAnswer = openKitchenStep
    ? questionAnswers[getQuestionKey(task.id, openKitchenStep.id)]
    : undefined;
  const requestQuestionForStep = (step: InternalProcessStep) => {
    if (!step.needsUserInput) return;
    const answerKey = getQuestionKey(task.id, step.id);
    if (questionAnswers[answerKey]) return;
    if (
      questionForThisTask?.status === "waiting" &&
      questionForThisTask.internalStepId === step.id
    ) {
      return;
    }

    onQuestionPrompt?.({
      taskId: task.id,
      internalStepId: step.id,
      taskTitle: catalogItem.title,
      internalStepTitle: step.title,
      question:
        step.userQuestion ??
        "특허 검색 범위를 넓게 유지할까요, 아니면 등록가능성을 높이기 위해 정밀하게 좁힐까요?",
      scriptedAnswer: step.scriptedAnswer,
    });
  };
  const downloadArtifacts = useMemo(
    () => createDownloadArtifacts(project, stage, task, catalogItem, taskArtifacts, candidates),
    [project, stage, task, catalogItem, taskArtifacts, candidates],
  );

  useEffect(() => {
    if (!drawerOpen) return;

    setActiveTab("detail");
    setTaskPhase("detail");
    setTraceCursor(0);
    setSelectedInternalStepId(null);
    setActiveOpenKitchenStepId(null);
    setActiveInteractionPrompt(null);

    if (!autoCycle) return;

    const isCollectionTask = task.id === "stage-1-task-9";
    const timers = [
      window.setTimeout(() => {
        setActiveTab("aiCheck");
        setTaskPhase("aiCheck");
      }, isCollectionTask ? 15000 : captureMode ? 2300 : 850),
      window.setTimeout(() => {
        setActiveTab("ruleCheck");
        setTaskPhase("ruleCheck");
      }, isCollectionTask ? 17500 : captureMode ? 3600 : 1700),
      window.setTimeout(() => {
        setActiveTab("download");
        setTaskPhase("download");
      }, isCollectionTask ? 19800 : captureMode ? 4850 : 2550),
    ];

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [autoCycle, captureMode, drawerOpen, task.id]);

  useEffect(() => {
    if (!drawerOpen) return;

    if (!autoCycle) return;
    if (questionWaiting) return;

    const maxCursor = Math.max(0, catalogItem.internalSteps.length - 1);
    const timer = window.setInterval(() => {
      setTraceCursor((current) =>
        current >= maxCursor
          ? current
          : current + 1,
      );
    }, task.id === "stage-1-task-9" ? 1250 : captureMode ? 620 : 430);

    return () => window.clearInterval(timer);
  }, [autoCycle, captureMode, catalogItem.agentTrace.length, catalogItem.internalSteps.length, drawerOpen, questionWaiting, task.id]);

  useEffect(() => {
    if (!drawerOpen) return;

    const currentStep = catalogItem.internalSteps[Math.min(traceCursor, catalogItem.internalSteps.length - 1)];
    if (!currentStep) return;

    setSelectedInternalStepId((selected) => (autoCycle ? currentStep.id : selected ?? currentStep.id));
    if (autoCycle && task.id === "stage-1-task-9") {
      setActiveOpenKitchenStepId(currentStep.id);
    }

    if (autoCycle && currentStep.needsUserInput) {
      requestQuestionForStep(currentStep);
    }

    if (autoCycle && false && task.id !== "stage-1-task-9" && currentStep.needsUserInput && !activeInteractionPrompt) {
      setActiveInteractionPrompt({
        taskId: task.id,
        subProcessId: currentStep.id,
        question: currentStep.userQuestion ?? "현재 세부 처리 방향을 선택해 주세요.",
        options: currentStep.userOptions ?? ["균형형"],
        selectedAnswer: currentStep.scriptedAnswer ?? currentStep.userOptions?.[0] ?? "균형형",
      });
    }
  }, [activeInteractionPrompt, autoCycle, catalogItem.internalSteps, drawerOpen, questionAnswers, questionForThisTask, task.id, traceCursor]);

  if (!drawerOpen) {
    return null;
  }

  const phaseIndex = tabs.findIndex((tab) => tab.id === taskPhase);
  const downloadReady =
    activeTab === "download" || phaseIndex >= tabs.findIndex((tab) => tab.id === "download");
  const taskLifecycle: TaskLifecycle = !drawerOpen
    ? "idle"
    : activeInteractionPrompt || questionWaiting
      ? "waitingUser"
      : activeTab === "detail"
        ? selectedInternalStepId
          ? "internalProcess"
          : "detail"
        : activeTab === "aiCheck"
          ? "aiSelfCheck"
          : activeTab === "ruleCheck"
            ? "ruleCheck"
            : downloadReady
              ? "downloadReady"
              : "opened";

  return (
    <>
    <aside
      data-capture-focus="drawer"
      data-task-lifecycle={taskLifecycle}
      className={[
        "fixed z-50 overflow-auto rounded-lg border border-cyan-600/35 bg-cyan-50/95 p-4 text-slate-950 shadow-[0_24px_80px_rgba(8,47,73,0.45),0_0_0_1px_rgba(8,145,178,0.18)] backdrop-blur-xl",
        captureMode
          ? "bottom-3 left-3 right-3 max-h-[78vh] w-auto sm:left-auto sm:right-5 sm:top-[8vh] sm:max-h-[82vh] sm:w-[min(440px,calc(100vw-2rem))]"
          : "right-5 top-[8vh] max-h-[82vh] w-[min(440px,calc(100vw-2rem))]",
      ].join(" ")}
    >
      <div className="-m-4 mb-3 flex items-start justify-between gap-3 border-b border-cyan-700/20 bg-white/65 p-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-cyan-800">
            Stage {stage.order} / {stage.title} / {task.order}. {catalogItem.label}
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-950">{catalogItem.title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-cyan-700/25 bg-cyan-950 px-2 py-1.5 text-cyan-50 transition hover:bg-slate-900"
          aria-label="Close drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-3 grid grid-cols-4 gap-1 rounded-md border border-cyan-700/20 bg-white/70 p-1">
        {tabs.map((tab, index) => {
          const selected = activeTab === tab.id;
          const completed = index < phaseIndex;
          const ready = tab.id === "download" && downloadReady;
          const pending = index > phaseIndex;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={[
                "flex min-h-12 flex-col items-center justify-center gap-1 rounded px-2 py-2 text-xs transition",
                selected
                  ? "border border-cyan-500 bg-cyan-700 text-white shadow-[0_0_18px_rgba(8,145,178,0.35)]"
                  : completed || ready
                    ? "border border-emerald-600/25 bg-emerald-100 text-emerald-900"
                    : pending
                      ? "border border-slate-300/50 bg-slate-100 text-slate-500"
                      : "border border-cyan-700/15 bg-cyan-100 text-cyan-900",
              ].join(" ")}
            >
              <span className="inline-flex items-center gap-1">
                {selected && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {!selected && (completed || ready) && <Check className="h-3.5 w-3.5" />}
                {tab.label}
              </span>
              <span className="text-[10px] opacity-75">
                {selected ? "active" : completed || ready ? "completed" : "pending"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mb-3 rounded-md border border-cyan-700/15 bg-white/70 px-3 py-2 text-xs text-slate-700">
        입력 확인 → 특허 로직 실행 → AI 자기점검 → 규칙 기반 검증 → 근거원장 연결 → 산출물 준비 → 다음 소작업
      </div>

      <div className="rounded-md border border-cyan-700/20 bg-white/80 p-3 text-sm">
        {activeTab === "detail" && (
          <DetailTab
            item={catalogItem}
            task={task}
            traceCursor={traceCursor}
            selectedInternalStepId={selectedInternalStepId}
            activeOpenKitchenStepId={activeOpenKitchenStepId}
            openKitchenVisible={activeOpenKitchenStepId !== null}
            activeQuestionPrompt={questionForThisTask}
            questionAnswers={questionAnswers}
            onSelectInternalStep={(step) => {
              setSelectedInternalStepId(step.id);
              setActiveOpenKitchenStepId(step.id);
              const nextCursor = catalogItem.internalSteps.findIndex((item) => item.id === step.id);
              if (nextCursor >= 0) {
                setTraceCursor(nextCursor);
              }
              requestQuestionForStep(step);
              if (step.needsUserInput && false && task.id !== "stage-1-task-9") {
                setActiveInteractionPrompt({
                  taskId: task.id,
                  subProcessId: step.id,
                  question: step.userQuestion ?? "현재 세부 처리 방향을 선택해 주세요.",
                  options: step.userOptions ?? ["균형형"],
                  selectedAnswer: step.scriptedAnswer ?? step.userOptions?.[0] ?? "균형형",
                });
              }
            }}
            onCloseOpenKitchen={() => setActiveOpenKitchenStepId(null)}
          />
        )}
        {activeTab === "aiCheck" && <Checklist title="AI 자기점검 결과" status="통과" items={catalogItem.aiSelfCheck} />}
        {activeTab === "ruleCheck" && <Checklist title="규칙 기반 검증 결과" status="통과" items={catalogItem.ruleValidation} />}
        {activeTab === "download" && (
          <DownloadsTab artifacts={downloadArtifacts} downloadReady={downloadReady} />
        )}
      </div>

      {questionForThisTask?.status === "waiting" && (
        <AIQuestionPopup prompt={questionForThisTask} />
      )}

      {activeInteractionPrompt && (
        <InteractionQuestionPopup
          prompt={activeInteractionPrompt}
          onSelect={(answer) =>
            setActiveInteractionPrompt({
              ...activeInteractionPrompt,
              selectedAnswer: answer,
            })
          }
          onClose={() => setActiveInteractionPrompt(null)}
        />
      )}
    </aside>
    <OpenKitchenModal
      open={activeOpenKitchenStepId !== null}
      step={openKitchenStep}
      answer={openKitchenAnswer}
      waitingForAnswer={
        questionForThisTask?.status === "waiting" &&
        questionForThisTask.internalStepId === openKitchenStep?.id
      }
      onClose={() => setActiveOpenKitchenStepId(null)}
    />
    </>
  );
}

function DetailTab({
  item,
  task,
  traceCursor,
  selectedInternalStepId,
  activeOpenKitchenStepId,
  openKitchenVisible,
  activeQuestionPrompt,
  questionAnswers,
  onSelectInternalStep,
  onCloseOpenKitchen,
}: {
  item: TaskCatalogItem;
  task: WorkflowTask;
  traceCursor: number;
  selectedInternalStepId: string | null;
  activeOpenKitchenStepId: string | null;
  openKitchenVisible: boolean;
  activeQuestionPrompt: ActiveQuestionPrompt | null;
  questionAnswers: Record<string, string>;
  onSelectInternalStep: (step: InternalProcessStep) => void;
  onCloseOpenKitchen: () => void;
}) {
  const trace: AgentTraceStep[] = item.agentTrace.map((step, index) => ({
    ...step,
    status:
      index < traceCursor
        ? "completed"
        : index === traceCursor
          ? "running"
          : step.status === "blocked"
            ? "blocked"
            : "pending",
  }));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold text-slate-950">{item.title}</span>
        <span className={["rounded-md border px-2 py-1 text-xs", statusClass[task.status]].join(" ")}>
          {task.status === "running" ? "현재 작업" : statusLabel[task.status]}
        </span>
      </div>
      <Info label="작업 목적" value={item.purpose} />
      <NestedProcessWorkspace
        steps={item.internalSteps}
        cursor={traceCursor}
        selectedStepId={selectedInternalStepId}
        activeOpenKitchenStepId={activeOpenKitchenStepId}
        openKitchenVisible={openKitchenVisible}
        taskId={task.id}
        activeQuestionPrompt={activeQuestionPrompt}
        questionAnswers={questionAnswers}
        onSelectStep={onSelectInternalStep}
        onCloseOpenKitchen={onCloseOpenKitchen}
      />
      <AgentTimeline steps={trace} />
      <SourcePanel steps={trace} />
      {item.formulas.length > 0 && <FormulaPanel formulas={item.formulas} />}
      {item.outputTables.length > 0 && <OutputTables tables={item.outputTables} traceCursor={traceCursor} />}
      <InfoList
        label="소작업 제어 흐름"
        values={[
          "현재 소작업명 표시",
          "입력 데이터 확인",
          "특허 기반 처리 로직 실행",
          "AI 자기점검",
          "규칙 기반 검증",
          "근거원장 연결",
          "산출물 준비",
          "사용자 확인 또는 다음 소작업 이동",
        ]}
      />
      <Info label="특허 기반 로직" value={item.patentLogic} />
      <InfoList label="입력 데이터" values={item.inputData} />
      <InfoList label="처리 단계" values={item.processSteps} />
      <InfoList label="산출 데이터" values={item.outputData} />
      <InfoList label="근거원장 필드" values={item.evidenceFields} />
      <Info label="근거원장 ID" value={item.evidenceLedgerId} />
      <Info label="다음 작업" value={item.nextAction} />
    </div>
  );
}

function NestedProcessWorkspace({
  steps,
  cursor,
  selectedStepId,
  activeOpenKitchenStepId,
  openKitchenVisible,
  taskId,
  activeQuestionPrompt,
  questionAnswers,
  onSelectStep,
  onCloseOpenKitchen,
}: {
  steps: InternalProcessStep[];
  cursor: number;
  selectedStepId: string | null;
  activeOpenKitchenStepId: string | null;
  openKitchenVisible: boolean;
  taskId: string;
  activeQuestionPrompt: ActiveQuestionPrompt | null;
  questionAnswers: Record<string, string>;
  onSelectStep: (step: InternalProcessStep) => void;
  onCloseOpenKitchen: () => void;
}) {
  const stepRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const enrichedSteps = steps.map((step, index) => ({
    ...step,
    status:
      index < cursor
        ? "completed"
        : index === cursor
          ? activeQuestionPrompt?.status === "waiting" &&
            activeQuestionPrompt.internalStepId === step.id
            ? "waiting_user"
            : "running"
          : step.status,
  }));
  const selectedStep =
    enrichedSteps.find((step) => step.id === selectedStepId) ??
    enrichedSteps[Math.min(cursor, Math.max(enrichedSteps.length - 1, 0))];
  const workspaceTitle = steps.some((step) => step.id === "literature-candidates")
    ? "자료 수집 작업실"
    : "소작업 내부 처리 단계";

  useEffect(() => {
    if (!selectedStep?.id) return;

    stepRefs.current[selectedStep.id]?.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "nearest",
    });
  }, [selectedStep?.id]);

  return (
    <section className="rounded-md border border-cyan-700/20 bg-slate-950 p-3 text-cyan-50 shadow-[inset_0_0_24px_rgba(8,145,178,0.18)]">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200/80">
            Open Kitchen Workspace
          </div>
          <div className="text-sm font-semibold text-white">{workspaceTitle}</div>
        </div>
        <span className="rounded border border-cyan-300/25 bg-cyan-300/10 px-2 py-1 text-[11px] text-cyan-100">
          {selectedStep?.status ?? "pending"}
        </span>
      </div>

      <div className="grid gap-2">
        {enrichedSteps.map((step, index) => {
          const selected = selectedStep?.id === step.id;
          return (
            <button
              key={step.id}
              ref={(element) => {
                stepRefs.current[step.id] = element;
              }}
              type="button"
              onClick={() => onSelectStep(step)}
              className={[
                "grid grid-cols-[auto_1fr_auto] items-start gap-2 rounded-md border p-2 text-left text-xs transition",
                selected
                  ? "border-cyan-300/65 bg-cyan-300/15 shadow-[0_0_18px_rgba(34,211,238,0.22)]"
                  : "border-cyan-200/12 bg-white/[0.04] hover:border-cyan-200/35",
              ].join(" ")}
            >
              <span
                className={[
                  "flex h-5 w-5 items-center justify-center rounded-full border text-[10px]",
                  step.status === "completed"
                    ? "border-emerald-300 bg-emerald-300/15 text-emerald-100"
                    : step.status === "running" || step.status === "waiting_user"
                      ? "border-cyan-200 bg-cyan-300/20 text-white shadow-[0_0_12px_rgba(34,211,238,0.45)]"
                      : "border-slate-500 bg-slate-700/50 text-slate-300",
                ].join(" ")}
              >
                {step.status === "completed" ? <Check className="h-3 w-3" /> : index + 1}
              </span>
              <span>
                <span className="block font-semibold text-white">{step.title}</span>
                <span className="mt-0.5 block leading-5 text-cyan-50/68">{step.purpose}</span>
              </span>
              {step.needsUserInput && (
                <span className="rounded border border-amber-300/35 bg-amber-300/10 px-1.5 py-0.5 text-[10px] text-amber-100">
                  확인
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function OpenKitchenStepPanel({
  step,
  cursor,
  answer,
  waitingForAnswer,
  onClose,
}: {
  step: InternalProcessStep;
  cursor: number;
  answer?: string;
  waitingForAnswer?: boolean;
  onClose: () => void;
}) {
  const title = getOpenKitchenTitle(step);

  return (
    <div
      data-open-kitchen-step-id={step.id}
      className="mt-3 rounded-lg border border-cyan-300/70 bg-cyan-50 p-3 text-slate-950 shadow-[0_0_0_1px_rgba(8,145,178,0.18),0_0_34px_rgba(8,145,178,0.22)]"
    >
      <div className="mb-3 flex items-start justify-between gap-3 border-b border-cyan-700/15 pb-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-800">
            Open Kitchen Workspace
          </div>
          <div className="mt-1 text-base font-bold text-slate-950">{title}</div>
          <p className="mt-1 text-xs leading-5 text-slate-700">{step.detail}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-cyan-700/25 bg-white px-2 py-1 text-xs font-semibold text-cyan-900 transition hover:bg-cyan-100"
        >
          닫기
        </button>
      </div>

      <OpenKitchenSpecificContent step={step} />

      {waitingForAnswer && (
        <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 shadow-[0_0_18px_rgba(251,191,36,0.2)]">
          <div className="font-bold">사용자 의도 확인 대기</div>
          <p className="mt-1 leading-5">
            하단 IP 작업 시작 입력창에 답변하면 이 하위 작업의 검색 전략에 반영됩니다.
          </p>
        </div>
      )}

      {answer && (
        <div className="mt-3 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-950">
          <div className="font-bold">사용자 의도 반영</div>
          <p className="mt-1 leading-5">{answer}</p>
          <ul className="mt-2 grid gap-1 text-emerald-900">
            <li>국내 적용 가능성이 높은 문헌을 우선 정렬합니다.</li>
            <li>등록가능성을 높이기 위해 청구항 충돌 위험이 큰 문헌은 후순위 처리합니다.</li>
            <li>한국 규제·인프라 조건을 검색 결과 정규화 기준에 반영합니다.</li>
          </ul>
        </div>
      )}

      {step.visibleWork && step.visibleWork.length > 0 && (
        <InfoList label="작업 로그" values={step.visibleWork} />
      )}
      {step.formulas && step.formulas.length > 0 && <FormulaPanel formulas={step.formulas} />}
      {step.tables && step.tables.length > 0 && <OutputTables tables={step.tables} traceCursor={cursor + 4} />}
      {step.outputSummary && (
        <div className="mt-3 rounded border border-emerald-300 bg-emerald-50 px-2 py-1.5 text-xs font-medium text-emerald-900">
          {step.outputSummary}
        </div>
      )}
    </div>
  );
}

function OpenKitchenSpecificContent({ step }: { step: InternalProcessStep }) {
  if (step.id === "ko-query") {
    return (
      <div className="grid gap-3">
        <Info label="작업 목적" value="KIPRIS 검색에 사용할 한국어 특허 검색식을 생성합니다." />
        <InfoList label="포함 키워드" values={["도심항공교통", "UAM", "버티포트", "착륙 순서", "슬롯 배정", "운항 절차"]} />
        <InfoList label="제외 키워드" values={["완구", "게임", "비항공 교통", "단순 예약"]} />
        <Info label="생성된 한국어 검색식" value={'("도심항공교통" OR "UAM" OR "버티포트") AND ("착륙 순서" OR "슬롯 배정" OR "운항 절차")'} />
        <InfoList label="적용 데이터베이스" values={["KIPRIS"]} />
        <InfoList label="근거원장 연결 필드" values={["searchQuerySet.ko", "queryVersion", "evidenceLedgerId"]} />
      </div>
    );
  }

  if (step.id === "en-query") {
    return (
      <div className="grid gap-3">
        <Info label="작업 목적" value="Google Patents, USPTO, Espacenet, J-PlatPat 검색에 사용할 영어 검색식을 생성합니다." />
        <InfoList label="포함 키워드" values={["urban air mobility", "UAM", "vertiport", "landing sequence", "slot allocation", "operation procedure"]} />
        <InfoList label="제외 키워드" values={["toy", "simulation game", "unrelated ground traffic"]} />
        <Info label="생성된 영어 검색식" value={'("urban air mobility" OR "UAM" OR "vertiport") AND ("landing sequence" OR "slot allocation" OR "operation procedure")'} />
        <InfoList label="적용 데이터베이스" values={["Google Patents", "USPTO", "Espacenet", "J-PlatPat"]} />
        <InfoList label="근거원장 연결 필드" values={["searchQuerySet.en", "expandedKeywords", "excludedKeywords"]} />
      </div>
    );
  }

  if (step.id === "ipc-cpc") {
    return (
      <OpenKitchenTable
        title="IPC/CPC 후보"
        columns={["후보 코드", "코드 설명", "선택 이유"]}
        rows={[
          ["B64F", "Ground or aircraft-carrier-deck installations", "버티포트 지상 인프라와 이착륙 절차를 포함"],
          ["G08G", "Traffic control systems", "항공교통관리와 슬롯 배정 제어에 대응"],
          ["G05D", "Systems for controlling position or course", "항공기 위치·경로 제어 조건을 확장 검색"],
        ]}
      />
    );
  }

  if (["kipris", "google-patents", "uspto", "jplatpat"].includes(step.id)) {
    return <SourceStatusPanel />;
  }

  if (step.id === "literature-candidates") {
    return (
      <OpenKitchenTable
        title="문헌 후보 표"
        columns={["문헌번호", "출원인", "공개일", "제목", "국가", "관련도"]}
        rows={[
          ["US20240123456A1", "Aero Mobility Inc.", "2024-04-11", "Vertiport landing sequence control", "US", 91],
          ["KR20230098765A", "한국항공기술원", "2023-09-18", "도심항공교통 착륙 슬롯 배정 방법", "KR", 88],
          ["JP2022123456A", "SkyRoute Systems", "2022-12-02", "Flight corridor allocation system", "JP", 81],
        ]}
      />
    );
  }

  if (step.id === "family-normalize") {
    return (
      <OpenKitchenTable
        title="정규화 요약 표"
        columns={["패밀리 ID", "대표 문헌", "관련 문헌 수", "대표 청구항", "정규화 상태"]}
        rows={[
          ["FAM-UAM-001", "US20240123456A1", 4, "Claim 1 selected", "완료"],
          ["FAM-UAM-002", "KR20230098765A", 2, "Claim 3 selected", "완료"],
        ]}
      />
    );
  }

  if (step.id === "representative-claim") {
    return (
      <div className="grid gap-3">
        <Info label="대표 문헌" value="US20240123456A1" />
        <Info label="대표 청구항 후보" value="Claim 1" />
        <InfoList label="구성요소 추출 필드" values={["기능요소: 착륙 순서 제어", "수단요소: 슬롯 배정 모듈", "데이터요소: 항공기 위치, 버티포트 가용 슬롯", "조건요소: 기상, 충돌 위험도", "효과요소: 착륙 지연 감소, 운항 안전성 향상"]} />
      </div>
    );
  }

  if (step.id === "evidence-ledger") {
    return (
      <div className="grid gap-2">
        <Info label="근거원장 ID" value="EL-UAM-2026-0017" />
        <Info label="데이터 기준일" value="2026-05-27" />
        <Info label="검색식 버전" value="query-v0.1" />
        <Info label="점수모델 버전" value="gap-score-v0.1" />
        <Info label="저장 상태" value="연결 완료" />
      </div>
    );
  }

  return <Info label="작업 과정" value={step.purpose} />;
}

function SourceStatusPanel() {
  return (
    <div className="grid gap-2">
      <Info label="검색식" value={'("UAM" OR "urban air mobility") AND ("vertiport slot" OR "landing sequence")'} />
      <OpenKitchenTable
        title="자료 소스 접근 상태"
        columns={["자료 소스", "검색식 적용 상태", "후보 수", "검색 상태"]}
        rows={[
          ["KIPRIS", "적용 완료", 18, "후보 정리"],
          ["Google Patents", "적용 완료", 42, "후보 정리"],
          ["USPTO", "적용 완료", 15, "후보 수집"],
          ["Espacenet", "적용 완료", 11, "패밀리 확인"],
          ["J-PlatPat", "대기", "-", "대기"],
        ]}
      />
    </div>
  );
}

function OpenKitchenTable({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-cyan-700/15 bg-white">
      <div className="border-b border-cyan-700/10 bg-cyan-100/70 px-3 py-2 text-xs font-bold text-cyan-950">
        {title}
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              {columns.map((column) => (
                <th key={column} className="whitespace-nowrap px-3 py-2 font-semibold">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.join("-")} className="border-t border-slate-100">
                {row.map((cell, index) => (
                  <td key={`${row.join("-")}-${index}`} className="whitespace-nowrap px-3 py-2 text-slate-800">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function getOpenKitchenTitle(step: InternalProcessStep) {
  const titles: Record<string, string> = {
    "ko-query": "한국어 검색식 생성 작업실",
    "en-query": "영어 검색식 생성 작업실",
    "ipc-cpc": "IPC/CPC 후보 생성 작업실",
    kipris: "KIPRIS 검색 준비 작업실",
    "google-patents": "Google Patents 검색 준비 작업실",
    uspto: "USPTO 검색 준비 작업실",
    jplatpat: "J-PlatPat 검색 준비 작업실",
    "literature-candidates": "문헌 후보 수집 작업실",
    "family-normalize": "특허 패밀리 정규화 작업실",
    "representative-claim": "대표 청구항 선출 작업실",
    "evidence-ledger": "근거원장 연결 작업실",
  };

  return titles[step.id] ?? `${step.title} 작업실`;
}

function AIQuestionPopup({ prompt }: { prompt: ActiveQuestionPrompt }) {
  return (
    <div className="fixed inset-x-4 bottom-28 z-[60] mx-auto max-w-md rounded-xl border border-amber-300/80 bg-white p-4 text-slate-950 shadow-[0_20px_70px_rgba(15,23,42,0.38),0_0_34px_rgba(251,191,36,0.22)]">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-amber-300 bg-amber-100 text-amber-800">
          <Bot className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
            AI 작업 질문
          </div>
          <div className="mt-1 text-sm font-bold text-slate-950">{prompt.taskTitle}</div>
          <div className="text-xs text-slate-600">{prompt.internalStepTitle}</div>
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-800">{prompt.question}</p>
      <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
        아래 입력창에 답변하면 현재 작업에 반영됩니다.
      </div>
    </div>
  );
}

function getQuestionKey(taskId: string, internalStepId: string) {
  return `${taskId}:${internalStepId}`;
}

function InteractionQuestionPopup({
  prompt,
  onSelect,
  onClose,
}: {
  prompt: InteractionPrompt;
  onSelect: (answer: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-md rounded-lg border border-amber-300/70 bg-white p-4 text-slate-950 shadow-[0_20px_70px_rgba(15,23,42,0.38)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
            Assistant Question
          </div>
          <div className="mt-1 text-sm font-bold">사용자 의도 확인</div>
        </div>
        <button type="button" onClick={onClose} className="rounded bg-slate-900 px-2 py-1 text-xs text-white">
          닫기
        </button>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-700">{prompt.question}</p>
      <div className="mt-3 grid gap-2">
        {prompt.options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onSelect(option)}
            className={[
              "rounded-md border px-3 py-2 text-left text-sm transition",
              option === prompt.selectedAnswer
                ? "border-amber-500 bg-amber-100 text-amber-950"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300",
            ].join(" ")}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="mt-2 rounded bg-slate-100 px-2 py-1.5 text-xs text-slate-600">
        현재 선택값은 다음 내부 단계의 입력 조건으로 연결됩니다.
      </div>
    </div>
  );
}

function Checklist({
  title,
  status,
  items,
}: {
  title: string;
  status: string;
  items: string[];
}) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="inline-flex items-center gap-2 font-semibold text-slate-950">
          <ShieldCheck className="h-4 w-4 text-emerald-700" />
          {title}
        </h3>
        <span className="rounded-md border border-emerald-700/25 bg-emerald-100 px-2 py-1 text-xs text-emerald-900">
          {status}
        </span>
      </div>
      <ul className="grid gap-1.5 text-sm text-slate-700">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AgentTimeline({ steps }: { steps: AgentTraceStep[] }) {
  return (
    <section className="rounded-md border border-cyan-700/15 bg-cyan-50/70 p-3">
      <div className="mb-2 text-xs font-semibold text-cyan-900">작업 진행 타임라인</div>
      <ol className="grid gap-2">
        {steps.map((step, index) => (
          <li key={step.id} className="grid grid-cols-[auto_1fr] gap-2 text-xs">
            <span
              className={[
                "mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border",
                step.status === "completed"
                  ? "border-emerald-600 bg-emerald-100 text-emerald-800"
                  : step.status === "running"
                    ? "border-cyan-600 bg-cyan-700 text-white shadow-[0_0_14px_rgba(8,145,178,0.45)]"
                    : step.status === "blocked"
                      ? "border-rose-500 bg-rose-100 text-rose-700"
                      : "border-slate-300 bg-slate-100 text-slate-500",
              ].join(" ")}
            >
              {step.status === "completed" ? <Check className="h-3 w-3" /> : index + 1}
            </span>
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-900">{step.label}</span>
                <span className="uppercase text-slate-500">{step.status}</span>
              </div>
              <p className="mt-0.5 leading-5 text-slate-600">{step.description}</p>
              {step.output && <p className="mt-1 text-cyan-800">{step.output}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function SourcePanel({ steps }: { steps: AgentTraceStep[] }) {
  const sourceSteps = steps.filter(
    (step) => step.source || step.query || typeof step.resultCount === "number",
  );

  if (sourceSteps.length === 0) return null;

  return (
    <section className="rounded-md border border-sky-700/15 bg-sky-50/75 p-3">
      <div className="mb-2 text-xs font-semibold text-sky-900">Source Panel</div>
      <div className="grid gap-2 text-xs text-slate-700">
        {sourceSteps.map((step) => (
          <div key={step.id} className="rounded border border-sky-700/10 bg-white/80 p-2">
            <div className="font-medium text-slate-950">{step.source ?? step.label}</div>
            {step.query && <div className="mt-1 break-words text-sky-900">검색식: {step.query}</div>}
            {typeof step.resultCount === "number" && (
              <div className="mt-1">수집 결과: {step.resultCount}건</div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function FormulaPanel({ formulas }: { formulas: FormulaBlock[] }) {
  return (
    <section className="rounded-md border border-amber-700/15 bg-amber-50/80 p-3">
      <div className="mb-2 text-xs font-semibold text-amber-900">계산 근거</div>
      <div className="grid gap-2">
        {formulas.map((formula) => (
          <div key={formula.title} className="rounded border border-amber-700/10 bg-white/80 p-2 text-xs">
            <div className="font-medium text-slate-950">{formula.title}</div>
            <pre className="mt-1 whitespace-pre-wrap rounded bg-slate-950 px-2 py-1.5 text-cyan-50">{formula.expression}</pre>
            <div className="mt-1 font-semibold text-amber-900">{formula.result}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function OutputTables({
  tables,
  traceCursor,
}: {
  tables: OutputTable[];
  traceCursor: number;
}) {
  return (
    <section className="rounded-md border border-slate-300 bg-white/90 p-3">
      <div className="mb-2 text-xs font-semibold text-slate-900">표 생성 과정</div>
      <div className="grid gap-3">
        {tables.map((table) => {
          const visibleRows = table.rows.slice(0, Math.max(1, Math.min(table.rows.length, traceCursor - 2)));

          return (
            <div key={table.title} className="overflow-hidden rounded border border-slate-200">
              <div className="bg-slate-100 px-2 py-1.5 text-xs font-medium text-slate-900">{table.title}</div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-[11px]">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      {table.columns.map((column) => (
                        <th key={column} className="whitespace-nowrap px-2 py-1 font-medium">{column}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row, rowIndex) => (
                      <tr key={`${table.title}-${rowIndex}`} className="border-t border-slate-100">
                        {row.map((cell, cellIndex) => (
                          <td key={`${table.title}-${rowIndex}-${cellIndex}`} className="whitespace-nowrap px-2 py-1 text-slate-700">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function DownloadsTab({
  artifacts,
  downloadReady,
}: {
  artifacts: MockDownloadArtifact[];
  downloadReady: boolean;
}) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="inline-flex items-center gap-2 font-semibold text-slate-950">
          <FileText className="h-4 w-4 text-sky-700" />
          다운로드 산출물
        </h3>
        <span
          className={[
            "rounded-md border px-2 py-1 text-xs",
            downloadReady
              ? "border-emerald-700/25 bg-emerald-100 text-emerald-900"
              : "border-slate-400/30 bg-slate-100 text-slate-500",
          ].join(" ")}
        >
          {downloadReady ? "다운로드 가능" : "검증 후 준비"}
        </span>
      </div>
      <div className="mb-2 rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-xs text-slate-600">
        Google Docs로 열기: Google Drive 연동 후 제공
      </div>
      <div className="grid gap-2">
        {artifacts.map((artifact) => (
          <button
            key={artifact.filename}
            type="button"
            disabled={!downloadReady || !artifact.enabled}
            onClick={() => downloadArtifact(artifact)}
            className={[
              "flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-left text-xs transition disabled:cursor-not-allowed",
              downloadReady && artifact.enabled
                ? "border-cyan-700/25 bg-white text-slate-800 hover:border-cyan-700/45 hover:bg-cyan-50"
                : "border-slate-300 bg-slate-100 text-slate-400",
            ].join(" ")}
          >
            <span className="min-w-0 truncate">{artifact.label}</span>
            <Download className="h-4 w-4 shrink-0 text-slate-500" />
          </button>
        ))}
      </div>
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 leading-5 text-slate-800">{value}</div>
    </div>
  );
}

function InfoList({ label, values }: { label: string; values: string[] }) {
  return (
    <div>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <ul className="mt-1 grid gap-1 text-slate-800">
        {values.map((value) => (
          <li key={value} className="flex gap-2 leading-5">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-700" />
            <span>{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function buildTaskCatalogItem(
  stage: WorkflowStage,
  task: WorkflowTask,
  legacy?: LegacyTaskDetail,
): TaskCatalogItem {
  const preset = getPreset(stage.order, task.order, task.name);
  const fallbackTitle = task.name;

  return {
    id: task.id,
    stageId: task.stageId,
    order: task.order,
    label: fallbackTitle,
    title: fallbackTitle,
    purpose: preset?.purpose ?? task.purpose,
    patentLogic: preset?.patentLogic ?? getStageDefaultLogic(stage.order),
    inputData: preset?.inputData ?? splitInput(task.inputData),
    processSteps: preset?.processSteps ?? getDefaultProcessSteps(stage.order, task.name),
    outputData: preset?.outputData ?? legacy?.outputs ?? [`${task.name} 처리 결과`, "evidenceLedgerId", "dataSnapshotDate"],
    evidenceFields: preset?.evidenceFields ?? ["candidateId", "dataSnapshotDate", "scoreModelVersion", "evidenceLedgerId"],
    aiSelfCheck: preset?.aiSelfCheck ?? buildAiCheck(task, stage.order),
    ruleValidation: preset?.ruleValidation ?? buildRuleValidation(stage.order),
    agentTrace: preset?.agentTrace ?? buildAgentTrace(stage, task),
    outputTables: preset?.outputTables ?? buildOutputTables(stage, task),
    formulas: preset?.formulas ?? buildFormulas(stage, task),
    internalSteps: preset?.internalSteps ?? buildInternalSteps(stage, task),
    evidenceLedgerId: legacy?.evidenceLedgerId ?? task.evidenceLedgerStatus,
    nextAction: task.nextAction,
  };
}

function buildAgentTrace(stage: WorkflowStage, task: WorkflowTask): AgentTraceStep[] {
  const base: AgentTraceStep[] = [
    {
      id: "input-check",
      label: "입력 조건 확인",
      status: "pending",
      description: "이전 소작업에서 승인된 출력과 현재 입력 필드를 대조합니다.",
      output: "candidateId, dataSnapshotDate, evidenceLedgerId 확인",
    },
  ];

  if (stage.order === 1) {
    return [
      ...base,
      {
        id: "query-build",
        label: "검색식 생성",
        status: "pending",
        description: "정책 신호와 기술 키워드를 결합해 다국어 특허 검색식을 만듭니다.",
        query: '("UAM" OR "urban air mobility") AND ("vertiport slot" OR "landing sequence")',
        output: "한국어/영어 검색식, 제외 키워드, 확장 키워드",
      },
      {
        id: "kipris",
        label: "KIPRIS 검색 준비",
        status: "pending",
        description: "국내 특허문헌 수집을 위한 KIPRIS 검색 조건을 구성합니다.",
        source: "KIPRIS",
        resultCount: 42,
      },
      {
        id: "google-patents",
        label: "Google Patents 검색 준비",
        status: "pending",
        description: "영문 확장 키워드와 제외 키워드로 글로벌 문헌 후보를 수집합니다.",
        source: "Google Patents",
        resultCount: 58,
      },
      {
        id: "uspto",
        label: "USPTO 검색 준비",
        status: "pending",
        description: "미국 공개문헌의 대표 청구항 후보를 수집합니다.",
        source: "USPTO",
        resultCount: 21,
      },
      {
        id: "espacenet-jplatpat",
        label: "Espacenet / J-PlatPat 검색 준비",
        status: "pending",
        description: "유럽·일본 문헌의 패밀리 관계와 중복 여부를 확인합니다.",
        source: "Espacenet / J-PlatPat",
        resultCount: 16,
      },
      {
        id: "normalize",
        label: "문헌 정규화",
        status: "pending",
        description: "특허 패밀리, 대표 청구항, 국가별 문헌을 묶고 중복을 제거합니다.",
        output: "대표 문헌 28건, 중복 제거 17건",
      },
      {
        id: "claim-component",
        label: "대표 청구항 선출·구성요소 추출",
        status: "pending",
        description: "대표 청구항에서 기능요소, 수단요소, 데이터요소, 조건요소를 추출합니다.",
        output: "claimComponentMap",
      },
      {
        id: "imbalance-table",
        label: "정책-특허 불균형 표 생성",
        status: "pending",
        description: "정책·공공발주·기업출원 신호와 특허밀도를 비교합니다.",
        output: "policyPatentImbalanceArea",
      },
      {
        id: "ledger-save",
        label: "근거원장 저장",
        status: "pending",
        description: "검색식, 기준일, 수집 근거, 비교표를 근거원장에 연결합니다.",
        output: "evidenceLedgerId",
      },
      {
        id: "artifact-ready",
        label: "DOCX 산출물 준비",
        status: "pending",
        description: "검색 전략, 비교표, 후보 근거를 Word 문서로 묶습니다.",
        output: "Word DOCX 다운로드 준비",
      },
    ];
  }

  if (stage.order === 2) {
    return [
      ...base,
      {
        id: "component-split",
        label: "구성요소 분해",
        status: "pending",
        description: "후보와 대표 청구항을 기능요소, 수단요소, 데이터요소, 조건요소로 분해합니다.",
        output: "componentElements",
      },
      {
        id: "claim-collision",
        label: "청구항 충돌도 산출",
        status: "pending",
        description: "직접 충돌, 부분 충돌, 비충돌, 공백 필드를 분류합니다.",
        formula: "claimNonCollisionScore = 20 - collisionRiskPenalty",
        output: "claimCollisionScore 0.18",
      },
      {
        id: "korea-gap",
        label: "한국 적용 공백 벡터 산출",
        status: "pending",
        description: "국내 규제·인프라·책임체계와 해외 선행기술의 불일치 필드를 계산합니다.",
        output: "koreaApplicationGapVector 0.82",
      },
      {
        id: "priority-score",
        label: "출원가치 점수 계산",
        status: "pending",
        description: "정책, 공공발주, 기업출원, 청구항 비충돌, 한국 적용 공백 점수를 합산합니다.",
        formula: "22 + 18 + 14 + 17 + 12 = 83 / 100",
        output: "priorityScore 83",
      },
      {
        id: "ranking-table",
        label: "후보 랭킹표 생성",
        status: "pending",
        description: "후보 10/137 범위를 표시하고 사용자 승인 게이트에 연결합니다.",
        output: "currentCandidateRange 10/137",
      },
      {
        id: "ledger-save",
        label: "근거원장 저장",
        status: "pending",
        description: "점수 근거, 모델 버전, 후보 랭킹을 근거원장에 저장합니다.",
        output: "evidenceLedgerId",
      },
    ];
  }

  if (stage.order === 3) {
    return [
      ...base,
      {
        id: "problem-structure",
        label: "기술문제 구조화",
        status: "pending",
        description: "후보의 정책-특허 불균형 영역을 명세서의 기술문제 필드로 변환합니다.",
        output: "technicalProblem",
      },
      {
        id: "solution-structure",
        label: "해결수단·구성요소 구조화",
        status: "pending",
        description: "핵심 구성요소, 대체 구성요소, 기대효과를 청구항 방향과 연결합니다.",
        output: "solutionMeans, componentElements",
      },
      {
        id: "rqi",
        label: "등록가능성 품질지수 산출",
        status: "pending",
        description: "신규성, 진보성, 청구항 충돌, 보정위험을 교차 검증합니다.",
        formula: "RQI = novelty 24 + inventiveStep 23 + clarity 22 + amendmentSafety 22",
        output: "RQI 91 / amendmentRisk low",
      },
      {
        id: "package",
        label: "구조화 패키지 생성",
        status: "pending",
        description: "명세서 생성 시스템에 넘길 구조화 패키지와 승인 게이트를 생성합니다.",
        output: "structuredSpecificationPackage",
      },
      {
        id: "ledger-save",
        label: "근거원장 저장",
        status: "pending",
        description: "구성요소, 효과, 선행문헌 포인터, 검증 결과를 근거원장에 연결합니다.",
        output: "evidenceLedgerId",
      },
    ];
  }

  return [
    ...base,
    {
      id: "confidentiality-split",
      label: "공개 가능 범위 분류",
      status: "pending",
      description: "비기밀 공개 정보와 NDA 필요 정보를 분리합니다.",
      output: "nonConfidentialScope",
    },
    {
      id: "market-fit",
      label: "적용시장·수요기관 정리",
      status: "pending",
      description: "수요기관 후보와 적용시장, 라이선싱 포인트를 정리합니다.",
      output: "potentialLicensees",
    },
    {
      id: "proposal-build",
      label: "비기밀 제안서 생성",
      status: "pending",
      description: "외부 공개 가능한 1페이지 제안서와 기술거래 요약자료를 생성합니다.",
      output: "nonConfidentialOnePager",
    },
    {
      id: "validation",
      label: "공개 위험 검증",
      status: "pending",
      description: "권리화 전 민감 정보 노출, 청구항 범위 왜곡, 근거 누락을 점검합니다.",
      output: "validationStatus passed",
    },
    {
      id: "artifact-ready",
      label: "거래 산출물 준비",
      status: "pending",
      description: "Word DOCX, PDF, 근거원장 JSON을 다운로드 가능 상태로 준비합니다.",
      output: "technologyTransferSummaryDocx",
    },
  ];
}

function buildOutputTables(stage: WorkflowStage, task: WorkflowTask): OutputTable[] {
  if (task.id === "stage-1-task-9") {
    return [
      {
        title: "문헌 후보 표",
        columns: ["문헌번호", "출원인", "공개일", "제목", "국가", "관련도", "대표 청구항 후보"],
        rows: [
          ["KR2024-0012481", "KARI", "2024-03-21", "UAM 교통관리 방법", "KR", 0.88, "예"],
          ["US2023-0184420", "Airspace Lab", "2023-06-15", "Vertiport slot allocation", "US", 0.84, "예"],
          ["EP2024-104882", "Urban Flight Systems", "2024-04-10", "Landing sequence management", "EP", 0.79, "예"],
          ["JP2024-091204", "Mobility Systems", "2024-09-02", "Urban flight routing", "JP", 0.74, "보조"],
          ["US2022-0291187", "AeroGrid Inc.", "2022-10-06", "Airspace queue control", "US", 0.69, "보조"],
        ],
      },
      {
        title: "정규화 요약 표",
        columns: ["패밀리 ID", "대표 문헌", "관련 문헌 수", "대표 청구항", "정규화 상태"],
        rows: [
          ["FAM-UAM-001", "KR2024-0012481", 3, "Claim 1", "완료"],
          ["FAM-UAM-002", "US2023-0184420", 4, "Claim 12", "완료"],
          ["FAM-UAM-003", "EP2024-104882", 2, "Claim 3", "검토"],
        ],
      },
    ];
  }

  if (stage.order === 1) {
    return [
      {
        title: "정책-특허 불균형 비교표",
        columns: ["기술문제", "정책 신호", "공공발주 신호", "기업출원 신호", "특허밀도", "공백 판단"],
        rows: [
          ["버티포트 슬롯 충돌", 92, 81, 54, 27, "고수요·저밀도"],
          ["비상 착륙 우선순위", 87, 76, 49, 33, "공백 후보"],
          ["도심 회랑 책임기록", 79, 72, 44, 29, "출원 검토"],
        ],
      },
      {
        title: "수집 문헌 후보",
        columns: ["문헌번호", "출원인", "공개일", "제목", "관련도", "대표 청구항"],
        rows: [
          ["KR2024-0012481", "KARI", "2024-03-21", "UAM 교통관리 방법", 0.88, "선정"],
          ["US2023-0184420", "Airspace Lab", "2023-06-15", "Vertiport slot allocation", 0.82, "선정"],
          ["JP2024-091204", "Mobility Systems", "2024-09-02", "Urban flight routing", 0.74, "보조"],
        ],
      },
    ];
  }

  if (stage.order === 2) {
    return [
      {
        title: task.order === 9 ? "청구항 구성요소 비교표" : "후보 랭킹표",
        columns:
          task.order === 9
            ? ["문헌번호", "기능요소", "수단요소", "데이터요소", "조건요소", "효과요소", "충돌도"]
            : ["순위", "후보명", "우선순위 점수", "청구항 충돌도", "한국 적용 공백", "근거원장 ID"],
        rows:
          task.order === 9
            ? [
                ["KR2024-0012481", "슬롯 조정", "스케줄러", "운항 로그", "혼잡 조건", "지연 감소", "부분 충돌"],
                ["US2023-0184420", "착륙 순서", "우선순위 큐", "버티포트 상태", "기상 조건", "안전성", "비충돌"],
              ]
            : [
                [1, "버티포트 슬롯 충돌 예측", 83, "low", 0.82, "ledger-uam-20260527-score"],
                [2, "비상 착륙 우선순위 기록", 79, "medium", 0.76, "ledger-uam-20260527-score"],
                [3, "도심 회랑 책임추적", 74, "low", 0.71, "ledger-uam-20260527-score"],
              ],
      },
    ];
  }

  if (stage.order === 3) {
    return [
      {
        title: "명세서 구조화 필드표",
        columns: ["필드", "생성값", "검증 포인트", "상태"],
        rows: [
          ["technicalProblem", "버티포트 슬롯 충돌로 인한 지연", "정책 근거 연결", "완료"],
          ["solutionMeans", "상태 기반 우선순위 큐", "구성요소 명확성", "완료"],
          ["expectedEffects", "지연 감소 및 책임기록 확보", "효과-수단 연결", "검증"],
        ],
      },
    ];
  }

  return [
    {
      title: "기술거래 자료 구성표",
      columns: ["섹션", "외부 공개 여부", "핵심 내용", "산출물"],
      rows: [
        ["비기밀 요약", "공개", "문제·해결수단·효과 요약", "DOCX/PDF"],
        ["권리화 범위", "부분 공개", "청구항 방향 요약", "DOCX"],
        ["타깃 기업", "내부", "수요기관 10곳", "JSON/CSV"],
      ],
    },
  ];
}

function buildFormulas(stage: WorkflowStage, task: WorkflowTask): FormulaBlock[] {
  if (stage.order === 2) {
    return [
      {
        title: "후보 우선순위 점수",
        expression:
          "priorityScore = policySignalScore * 0.25 + procurementSignalScore * 0.20 + corporateFilingSignalScore * 0.15 + claimNonCollisionScore * 0.25 + koreaGapScore * 0.15",
        result: "22 + 18 + 14 + 17 + 12 = 83 / 100",
      },
    ];
  }

  if (stage.order === 3) {
    return [
      {
        title: "등록가능성 품질지수",
        expression: "RQI = 신규성 방어력 + 진보성 방어력 + 명확성 + 보정 안전성",
        result: "RQI 91 / 보정위험 낮음",
      },
    ];
  }

  if (stage.order === 1 && [12, 14, 15].includes(task.order)) {
    return [
      {
        title: "정책-특허 불균형 판단",
        expression: "imbalanceScore = demandSignal - patentDensityRisk + corporateExecutionSignal",
        result: "고수요·저밀도 후보 영역 3개 식별",
      },
    ];
  }

  return [];
}

function buildInternalSteps(stage: WorkflowStage, task: WorkflowTask): InternalProcessStep[] {
  const tables = buildOutputTables(stage, task);
  const formulas = buildFormulas(stage, task);

  if (task.id === "stage-1-task-9") {
    return [
      {
        id: "input-check",
        title: "입력 조건 확인",
        purpose: "검색에 사용할 기술 키워드, 검색식, IPC/CPC 후보를 확인합니다.",
        status: "pending",
        detail: "Stage 1의 이전 출력 중 승인된 키워드와 검색 조건만 사용합니다.",
        visibleWork: ["기술 키워드: UAM, 버티포트, 착륙 순서, 슬롯 배정", "데이터 기준일: 2026-05-27", "검색식 버전: query-v0.1"],
      },
      {
        id: "ko-query",
        title: "한국어 검색식 생성",
        purpose: "KIPRIS 검색에 사용할 한국어 검색식을 생성합니다.",
        status: "pending",
        detail: "검색 목적, 포함 키워드, 제외 키워드, 적용 데이터베이스, 근거원장 연결 필드를 함께 기록합니다.",
        visibleWork: [
          '검색식: ("도심항공교통" OR "UAM" OR "버티포트") AND ("착륙 순서" OR "슬롯 배정" OR "운항 절차")',
          "포함 키워드: 도심항공교통, 버티포트, 착륙 순서, 슬롯 배정",
          "제외 키워드: 장난감, 게임, 비항공 교통",
          "적용 데이터베이스: KIPRIS",
          "근거원장 필드: searchQuerySet.ko",
        ],
      },
      {
        id: "en-query",
        title: "영어 검색식 생성",
        purpose: "Google Patents, USPTO, Espacenet, J-PlatPat 검색에 사용할 영어 검색식을 생성합니다.",
        status: "pending",
        detail: "영문 동의어와 확장 키워드를 묶고 소스별 검색 구문 차이를 정리합니다.",
        visibleWork: [
          '검색식: ("urban air mobility" OR "UAM" OR "vertiport") AND ("landing sequence" OR "slot allocation" OR "operation procedure")',
          "포함 키워드: urban air mobility, vertiport, landing sequence, slot allocation",
          "제외 키워드: toy, simulation game, unrelated ground traffic",
          "근거원장 필드: searchQuerySet.en",
        ],
      },
      {
        id: "ipc-cpc",
        title: "IPC/CPC 후보 생성",
        purpose: "검색 정확도를 높이기 위한 특허분류 후보를 생성합니다.",
        status: "pending",
        detail: "항공교통관리, 운항 절차, 데이터 처리, 스케줄링 관련 분류를 후보로 둡니다.",
        visibleWork: ["G08G 5/00", "B64F 1/36", "G06Q 10/06", "G06F 16/00"],
      },
      {
        id: "kipris",
        title: "KIPRIS 검색 준비",
        purpose: "국내 특허문헌 수집을 위한 검색식을 적용합니다.",
        status: "pending",
        detail: "한국어 검색식과 IPC/CPC 후보를 KIPRIS 검색 조건으로 묶습니다.",
        visibleWork: ["KIPRIS · 검색식 적용 완료 · 후보 18건"],
      },
      {
        id: "google-patents",
        title: "Google Patents 검색 준비",
        purpose: "글로벌 특허문헌 후보를 수집합니다.",
        status: "pending",
        detail: "영문 검색식과 확장 키워드로 글로벌 문헌 후보를 모읍니다.",
        visibleWork: ["Google Patents · 검색식 적용 완료 · 후보 42건"],
      },
      {
        id: "uspto",
        title: "USPTO 검색 준비",
        purpose: "미국 공개문헌의 대표 청구항 후보를 수집합니다.",
        status: "pending",
        detail: "미국 공개문헌에서 UAM 운항 절차와 슬롯 배정 관련 문헌을 필터링합니다.",
        visibleWork: ["USPTO · 후보 수집 중 · 후보 15건"],
      },
      {
        id: "jplatpat",
        title: "J-PlatPat 검색 준비",
        purpose: "일본 문헌의 패밀리 관계와 중복 여부를 확인합니다.",
        status: "pending",
        detail: "J-PlatPat과 Espacenet 결과를 특허 패밀리 단위로 연결할 준비를 합니다.",
        visibleWork: ["Espacenet · 검색식 적용 완료 · 후보 11건", "J-PlatPat · 대기"],
      },
      {
        id: "literature-candidates",
        title: "문헌 후보 수집",
        purpose: "문헌번호, 출원인, 공개일, 제목, 국가, 관련도를 표로 정리합니다.",
        status: "pending",
        detail: "대표 청구항 후보 여부를 함께 표시하여 다음 정규화 단계의 입력으로 넘깁니다.",
        tables: tables.slice(0, 1),
        outputSummary: "문헌 후보 5건 우선 정리",
      },
      {
        id: "user-scope-question",
        title: "검색 범위 의도 확인",
        purpose: "국내 적용 가능성과 등록가능성 기준을 사용자 답변으로 보정합니다.",
        status: "pending",
        detail: "답변은 한국 규제·인프라 조건 반영 및 정밀 검색 범위 조정에 연결됩니다.",
        needsUserInput: true,
        userQuestion: "국내 적용 가능성을 우선해서 한국 규제·인프라 조건을 강하게 반영할까요?",
        userOptions: ["한국 적용 가능성 우선", "넓은 후보 확보", "등록가능성 중심 정밀 검색"],
        scriptedAnswer: "한국 적용 가능성을 우선하고, 등록가능성을 높이는 방향으로 정밀하게 좁혀줘.",
        outputSummary: "한국 적용 조건 우선 반영",
      },
      {
        id: "family-normalize",
        title: "특허 패밀리 정규화",
        purpose: "중복 문헌을 제거하고 국가별 패밀리 묶음을 생성합니다.",
        status: "pending",
        detail: "패밀리 ID, 대표 문헌, 관련 문헌 수, 대표 청구항, 정규화 상태를 정리합니다.",
        visibleWork: ["중복 문헌 제거", "국가별 패밀리 묶음", "대표 문헌 선택 기준: 관련도와 청구항 대표성"],
        tables: tables.slice(1, 2),
      },
      {
        id: "representative-claim",
        title: "대표 청구항 선출",
        purpose: "후속 청구항 충돌도 산출에 사용할 대표 청구항 후보를 고릅니다.",
        status: "pending",
        detail: "대표 청구항 후보에서 구성요소 추출 예정 필드를 정리합니다.",
        visibleWork: ["기능요소", "수단요소", "데이터요소", "조건요소", "효과요소"],
      },
      {
        id: "evidence-ledger",
        title: "근거원장 연결",
        purpose: "검색식, 소스 상태, 문헌 후보, 정규화 결과를 근거원장에 연결합니다.",
        status: "pending",
        detail: "나중에 Supabase evidence ledger로 교체될 필드 구조를 유지합니다.",
        visibleWork: ["근거원장 ID: EL-UAM-2026-0017", "데이터 기준일: 2026-05-27", "검색식 버전: query-v0.1", "점수모델 버전: gap-score-v0.1"],
      },
      {
        id: "word-report",
        title: "Word 리포트 준비",
        purpose: "자료 수집 과정과 표를 Word 산출물에 포함합니다.",
        status: "pending",
        detail: "DOCX에는 검색 목적, 검색식, IPC/CPC 후보, 자료 소스, 문헌 후보 표, 정규화 요약 표, 대표 청구항 선출 기준이 포함됩니다.",
        outputSummary: "국내외 특허 자료 수집 Word 리포트 준비",
      },
    ];
  }

  if (stage.order === 1 && [4, 5, 6, 9, 12].includes(task.order)) {
    return [
      {
        id: "keyword-check",
        title: "기술 키워드 확인",
        purpose: "입력 분야와 정책 신호에서 검색 기준어를 확정합니다.",
        status: "pending",
        detail: "UAM, urban air mobility, vertiport slot, landing sequence를 중심 키워드로 묶고 제외 키워드를 분리합니다.",
        visibleWork: ["핵심 키워드: UAM, vertiport, traffic management", "제외 키워드: toy, game, non-aviation", "근거원장 기준일 확인"],
        outputSummary: "검색 기준어 세트 준비",
      },
      {
        id: "ko-query",
        title: "한국어 검색식 생성",
        purpose: "KIPRIS용 한국어 검색식을 생성합니다.",
        status: "pending",
        detail: "도심항공교통, 버티포트, 착륙 순서, 슬롯 배정, 책임기록 키워드를 조합합니다.",
        visibleWork: ["(UAM OR 도심항공교통) AND (버티포트 OR 착륙장) AND (슬롯 OR 착륙순서)"],
      },
      {
        id: "en-query",
        title: "영어 검색식 생성",
        purpose: "글로벌 특허 DB용 영문 검색식을 생성합니다.",
        status: "pending",
        detail: "영문 동의어와 확장 키워드를 조합하고 검색 소스별 구문 차이를 정리합니다.",
        visibleWork: ['("UAM" OR "urban air mobility") AND ("vertiport slot" OR "landing sequence")', "확장 키워드: queue, priority, air traffic, landing order"],
      },
      {
        id: "ipc-cpc",
        title: "IPC/CPC 후보 생성",
        purpose: "검색 정확도를 높이기 위한 분류 후보를 생성합니다.",
        status: "pending",
        detail: "항공교통관리, 데이터 처리, 운항 스케줄링 관련 IPC/CPC 후보를 묶습니다.",
        visibleWork: ["G08G 5/00", "G06Q 10/06", "B64F 1/36"],
      },
      {
        id: "source-access",
        title: "자료 소스 접근",
        purpose: "KIPRIS, Google Patents, USPTO, Espacenet, J-PlatPat 검색 준비 상태를 확인합니다.",
        status: "pending",
        detail: "현재는 동일 데이터 계약을 사용하는 클라이언트 trace로 표시하며, 이후 Worker/API 이벤트로 교체됩니다.",
        visibleWork: ["KIPRIS 검색 준비", "Google Patents 검색 준비", "USPTO 검색 준비", "Espacenet / J-PlatPat 검색 준비"],
      },
      {
        id: "literature-collect",
        title: "문헌 후보 수집",
        purpose: "대표 문헌 후보를 표로 수집합니다.",
        status: "pending",
        detail: "문헌번호, 출원인, 공개일, 제목, 관련도, 대표 청구항 여부를 정리합니다.",
        tables: tables.slice(1, 2),
      },
      {
        id: "normalize",
        title: "특허 패밀리 정규화",
        purpose: "중복 문헌을 제거하고 대표 청구항을 선출합니다.",
        status: "pending",
        detail: "특허 패밀리 단위로 묶은 뒤 국가별 문헌과 대표 청구항을 연결합니다.",
        visibleWork: ["대표 문헌 28건", "중복 제거 17건", "대표 청구항 후보 12건"],
      },
      {
        id: "imbalance-table",
        title: "비교표 생성",
        purpose: "정책 신호와 특허밀도의 불균형을 표로 만듭니다.",
        status: "pending",
        detail: "고수요·저밀도 영역을 후보 데이터 객체로 넘길 수 있게 구조화합니다.",
        tables: tables.slice(0, 1),
        outputSummary: "policyPatentImbalanceArea 생성",
      },
      {
        id: "ledger-report",
        title: "근거원장 저장·Word 리포트 준비",
        purpose: "검색식, 문헌 후보, 비교표를 근거원장과 DOCX 산출물에 연결합니다.",
        status: "pending",
        detail: "다음 소작업은 승인된 검색식과 대표 문헌 후보만 입력으로 사용합니다.",
        outputSummary: "Word DOCX 산출물 준비",
      },
    ];
  }

  if (stage.order === 1) {
    return [
      {
        id: "stage1-input-check",
        title: "입력 데이터 확인",
        purpose: `${task.name}에 필요한 이전 출력과 사용자 입력 조건을 확인합니다.`,
        status: "pending",
        detail: "기술 분야, 입력 문장, 현재 프로젝트 기준일, 근거원장 연결 상태를 먼저 확인해 작업 범위를 고정합니다.",
        visibleWork: [
          `현재 소작업: ${task.name}`,
          "데이터 기준일: 2026-05-27",
          "근거원장 ID: EL-UAM-2026-0017",
        ],
        outputSummary: "입력 조건 확인 완료",
      },
      {
        id: "stage1-signal-process",
        title: "특허 공백 신호 처리",
        purpose: "정책·공공발주·기업출원 신호와 특허밀도 위험을 같은 후보 데이터 구조로 정렬합니다.",
        status: "pending",
        detail: "Stage 1의 모든 소작업은 후보 선별에 필요한 수요 신호, 특허 신호, 공백 판단 필드를 독립적으로 생성하거나 검증합니다.",
        visibleWork: [
          "policySignalVector 확인",
          "publicProcurementSignal 확인",
          "corporateFilingSignal 확인",
          "patentDensityRisk 확인",
        ],
      },
      {
        id: "stage1-result-assembly",
        title: "처리 결과 정리",
        purpose: "현재 소작업의 출력 필드를 다음 소작업이 사용할 수 있는 형태로 정리합니다.",
        status: "pending",
        detail: `${task.name} 결과를 후보 데이터 객체와 근거원장 필드에 연결합니다.`,
        tables,
        outputSummary: `${task.name} 결과 패키지 준비`,
      },
      {
        id: "stage1-ledger-link",
        title: "근거원장 연결",
        purpose: "입력, 판단 근거, 출력 필드를 추적 가능한 근거원장 항목으로 연결합니다.",
        status: "pending",
        detail: "나중에 Supabase evidence_ledger.id로 교체 가능한 필드를 유지합니다.",
        visibleWork: ["evidenceLedgerId: EL-UAM-2026-0017", "queryVersion: query-v0.1", "scoreModelVersion: gap-score-v0.1"],
      },
      {
        id: "stage1-artifact-ready",
        title: "Word 산출물 준비",
        purpose: "관리자/심사 시연에서 현재 소작업의 처리 과정과 결과를 DOCX로 내려받을 수 있게 준비합니다.",
        status: "pending",
        detail: "다운로드 탭의 Word DOCX는 현재 activeTaskId에 연결된 소작업명, 입력 데이터, 처리 단계, 검증 결과를 포함합니다.",
        outputSummary: "Word DOCX 산출물 준비",
      },
    ];
  }

  if (stage.order === 2) {
    return [
      {
        id: "candidate-object",
        title: "후보 데이터 객체 확인",
        purpose: "Stage 1에서 승인된 후보 객체를 로딩합니다.",
        status: "pending",
        detail: "candidateId, policySignalVector, patentDensityRisk, evidenceLedgerId를 확인합니다.",
        visibleWork: ["candidatePoolTotal: 137", "currentCandidateRange: 10/137"],
      },
      {
        id: "policy-score",
        title: "정책 신호 점수 계산",
        purpose: "정책문서와 R&D 계획의 수요 강도를 점수화합니다.",
        status: "pending",
        detail: "예산 증가율, 실증 시점, 발주기관 신호를 결합합니다.",
        outputSummary: "정책 신호 22 / 25",
      },
      {
        id: "procurement-score",
        title: "공공발주 신호 점수 계산",
        purpose: "공공기관 실행 가능성을 점수화합니다.",
        status: "pending",
        detail: "실증사업 공고와 발주 문서의 실행 신호를 반영합니다.",
        outputSummary: "공공발주 신호 18 / 20",
      },
      {
        id: "corporate-score",
        title: "기업출원 신호 점수 계산",
        purpose: "기업의 출원 움직임과 시장 진입 신호를 점수화합니다.",
        status: "pending",
        detail: "기업출원 증가율과 주요 출원인 분포를 반영합니다.",
        outputSummary: "기업출원 신호 14 / 20",
      },
      {
        id: "claim-noncollision",
        title: "청구항 비충돌 점수 계산",
        purpose: "대표 청구항과 후보 구성요소의 충돌 위험을 점검합니다.",
        status: "pending",
        detail: "기능요소, 수단요소, 데이터요소, 조건요소, 효과요소를 비교합니다.",
        tables: task.order === 9 ? tables : undefined,
        outputSummary: "청구항 비충돌 17 / 20",
      },
      {
        id: "korea-gap",
        title: "한국 적용 공백 점수 계산",
        purpose: "해외 선행기술과 국내 규제·인프라 차이를 점수화합니다.",
        status: "pending",
        detail: "국내 적용 조건의 매칭 실패 필드와 가중치를 계산합니다.",
        outputSummary: "한국 적용 공백 12 / 15",
      },
      {
        id: "priority-score",
        title: "우선순위 점수 산출",
        purpose: "후보별 출원 우선순위 점수를 계산합니다.",
        status: "pending",
        detail: "정책, 공공발주, 기업출원, 청구항 비충돌, 한국 적용 공백을 가중합산합니다.",
        formulas,
        outputSummary: "우선순위 점수 83 / 100",
      },
      {
        id: "ranking-ledger",
        title: "후보 랭킹표 생성·근거원장 저장",
        purpose: "후보 랭킹표와 점수모델 버전을 근거원장에 저장합니다.",
        status: "pending",
        detail: "사용자 승인 게이트에 연결할 후보 순서를 생성합니다.",
        tables: task.order === 9 ? undefined : tables,
        outputSummary: "후보 10/137 준비",
      },
      {
        id: "word-report",
        title: "Word 리포트 준비",
        purpose: "후보 점수와 근거 표를 DOCX 산출물로 묶습니다.",
        status: "pending",
        detail: "다운로드 탭에서 현재 소작업 기준 Word DOCX를 생성합니다.",
      },
    ];
  }

  if (stage.order === 3) {
    return [
      {
        id: "candidate-check",
        title: "입력 후보 확인",
        purpose: "선택 후보와 이전 승인 출력을 확인합니다.",
        status: "pending",
        detail: "candidateId, technicalProblem, solutionMeans, claimCollisionScore를 확인합니다.",
      },
      {
        id: "problem-confirm",
        title: "기술문제 재확인",
        purpose: "명세서의 기술문제 필드를 재정렬합니다.",
        status: "pending",
        detail: "정책-특허 불균형 근거와 선행기술 한계를 연결합니다.",
      },
      {
        id: "solution-extract",
        title: "핵심 해결수단 추출",
        purpose: "청구항 1에 들어갈 해결수단을 추출합니다.",
        status: "pending",
        detail: "핵심 구성요소와 대체 구성요소를 분리합니다.",
      },
      {
        id: "component-select",
        title: "필수 구성요소 선별",
        purpose: "권리범위와 등록가능성의 균형을 맞출 구성요소를 고릅니다.",
        status: "pending",
        detail: "구성요소가 너무 넓거나 좁지 않은지 1차 점검합니다.",
      },
      {
        id: "user-intent",
        title: "사용자 의도 확인",
        purpose: "청구항 방향과 보호 범위를 확인합니다.",
        status: "pending",
        detail: "사용자 선택은 청구항 1 초안 작성 단계의 입력으로 연결됩니다.",
        needsUserInput: true,
        userQuestion: "청구항 1을 넓게 잡아 권리범위를 우선할까요, 아니면 등록가능성을 높이기 위해 구체적으로 좁힐까요?",
        userOptions: ["권리범위 우선", "등록가능성 우선", "균형형", "사용자가 직접 입력"],
        scriptedAnswer: "균형형",
      },
      {
        id: "claim-draft",
        title: "청구항 1 초안 작성",
        purpose: "사용자 의도와 후보 구성요소를 반영해 청구항 1 초안을 구성합니다.",
        status: "pending",
        detail: "전제부, 구성요소, 기능적 연결, 효과를 청구항 문장으로 변환합니다.",
      },
      {
        id: "scope-check",
        title: "청구항 범위 과대/과소 점검",
        purpose: "등록가능성과 권리범위의 균형을 점검합니다.",
        status: "pending",
        detail: "RQI는 등록가능성을 높이기 위한 내부 품질지표이며 최종 등록 여부는 특허청 심사관 판단에 따릅니다.",
        formulas,
      },
      {
        id: "spec-package",
        title: "명세서 패키지·Word 산출물 준비",
        purpose: "청구항, 종속항, 부호, 도면, 실시예, RQI, 보정위험을 패키지로 묶습니다.",
        status: "pending",
        detail: "등록을 보장하지 않고, 등록가능성을 높이는 방향으로 명세서 품질과 근거 구조를 정리합니다.",
        tables,
        outputSummary: "Word DOCX 다운로드 준비",
      },
    ];
  }

  return [
    {
      id: "scope-classify",
      title: "공개 가능 범위 분류",
      purpose: "기술거래 자료에 공개할 수 있는 정보와 내부 정보를 분리합니다.",
      status: "pending",
      detail: "비기밀 공개형 자료와 NDA 이후 공개 자료를 분리합니다.",
      needsUserInput: true,
      userQuestion: "기술거래 자료는 비기밀 공개형으로 만들까요, 내부 검토형으로 만들까요?",
      userOptions: ["비기밀 공개형", "내부 검토형", "둘 다 생성"],
      scriptedAnswer: "비기밀 공개형",
    },
    {
      id: "market-target",
      title: "적용시장·타깃 기업 정리",
      purpose: "수요기관과 타깃 기업 후보를 정리합니다.",
      status: "pending",
      detail: "적용시장, 구매 가능 조직, 협업 가능 기업을 분류합니다.",
    },
    {
      id: "onepager",
      title: "비기밀 1페이지 제안서 생성",
      purpose: "외부 공개 가능한 제안서 구조를 만듭니다.",
      status: "pending",
      detail: "문제, 해결수단, 기대효과, 권리화 범위를 비기밀 문장으로 정리합니다.",
    },
    {
      id: "transfer-summary",
      title: "기술거래 등록 요약 생성",
      purpose: "기술거래 플랫폼 등록용 요약자료를 생성합니다.",
      status: "pending",
      detail: "기술개요, 차별성, 적용 분야, 라이선싱 포인트를 생성합니다.",
      tables,
    },
    {
      id: "validation",
      title: "공개 위험 검증",
      purpose: "권리화 전 민감 정보 노출 위험을 점검합니다.",
      status: "pending",
      detail: "청구항 범위 왜곡, 비밀정보 노출, 근거 누락을 점검합니다.",
    },
    {
      id: "word-package",
      title: "Word 산출물 준비",
      purpose: "기술거래 자료를 DOCX 산출물로 준비합니다.",
      status: "pending",
      detail: "Word DOCX는 Google Docs에서 열 수 있는 기본 호환 파일로 제공합니다.",
      outputSummary: "technology-transfer-summary.docx 준비",
    },
  ];
}

function getPreset(stageOrder: number, taskOrder: number, taskName: string): Partial<TaskCatalogItem> | null {
  if (stageOrder === 1 && taskOrder === 9) {
    return {
      title: "국내외 특허 자료 수집",
      purpose: "KIPRIS, Google Patents, USPTO, Espacenet, J-PlatPat에서 국내외 특허문헌 후보를 수집하고 대표 문헌과 대표 청구항 후보를 정리합니다.",
      patentLogic: "특허문헌 수집부 + 특허문헌 정규화부",
      inputData: ["기술 키워드", "한국어 검색식", "영어 검색식", "IPC/CPC 후보", "데이터 기준일"],
      processSteps: ["입력 조건 확인", "검색식 생성", "자료 소스 접근", "문헌 후보 수집", "특허 패밀리 정규화", "대표 청구항 선출", "근거원장 연결", "Word 리포트 준비"],
      outputData: ["searchQuerySet", "sourceCollectionStatus", "patentLiteratureCandidates", "normalizedPatentFamilies", "representativeClaimCandidates", "evidenceLedgerId"],
      evidenceFields: ["evidenceLedgerId", "dataSnapshotDate", "searchQueryVersion", "sourceDatabase", "documentNumber", "familyId"],
    };
  }

  if (stageOrder === 1 && taskOrder === 6) {
    return {
      title: "정책자료 조사",
      purpose: "정책문서, R&D 계획, 실증사업 공고, 공공발주 정보에서 수요 신호를 추출합니다.",
      patentLogic: "수요 신호 분석부",
      inputData: ["정책문서", "국가 R&D 계획", "실증사업 공고", "공공기관 발주 정보", "규제문서"],
      processSteps: ["기술명 추출", "적용 산업 추출", "실증 시점 추출", "예산 규모 및 예산 증가율 추출", "발주기관 및 참여기업 추출", "정책·공공발주 신호 벡터 생성"],
      outputData: ["policySignalVector", "publicProcurementSignal", "dataSnapshotDate", "evidenceLedgerId"],
    };
  }

  if (stageOrder === 1 && [4, 5].includes(taskOrder)) {
    return {
      title: taskOrder === 4 ? "특허 검색식 생성" : "IPC/CPC 후보 생성",
      purpose: "다국어 특허 검색식과 IPC/CPC 후보를 생성합니다.",
      patentLogic: "특허문헌 정규화부",
      inputData: ["기술 키워드", "문제 유형", "정책 신호", "IPC/CPC 후보"],
      processSteps: ["한국어 검색식 생성", "영어 검색식 생성", "IPC/CPC 후보 생성", "KIPRIS / Google Patents / USPTO / J-PlatPat 검색 전략 구성"],
      outputData: ["searchQuerySet", "ipcCpcCandidates", "patentDatabasePlan", "evidenceLedgerId"],
    };
  }

  if (stageOrder === 1 && [12, 14, 15].includes(taskOrder)) {
    return {
      title: taskOrder === 12 ? "특허밀도 산출" : "특허 공백 후보 도출",
      purpose: "정책-특허 불균형 영역에서 후보 데이터 객체를 생성합니다.",
      patentLogic: "불균형 분석부 + 후보 생성부",
      inputData: ["policySignalVector", "patentDensityRisk", "claimComponentMap"],
      processSteps: ["정책·공공발주·기업출원 신호와 특허밀도 비교", "고수요·저밀도 영역 식별", "운용절차, 예외처리, 책임기록, 연결기술 관점 후보 생성", "후보 간 중복 제거"],
      outputData: ["policyPatentImbalanceArea", "candidateDataObject", "candidatePoolTotal", "evidenceLedgerId"],
    };
  }

  if (stageOrder === 2 && taskOrder === 9) {
    return {
      title: "청구항 충돌도 산출",
      purpose: "후보와 선행특허 대표 청구항의 구성요소 중첩 위험을 평가합니다.",
      patentLogic: "청구항 충돌도 산출부",
      inputData: ["candidateDataObject", "representativeClaims", "componentElements"],
      processSteps: ["후보 구성요소 분해", "선행특허 대표 청구항 분해", "기능요소, 수단요소, 데이터요소, 조건요소, 효과요소 비교", "직접 충돌, 부분 충돌, 비충돌, 공백 분류"],
      outputData: ["claimCollisionScore", "collisionClass", "priorPatentReferences", "evidenceLedgerId"],
    };
  }

  if (stageOrder === 2 && taskOrder === 10) {
    return {
      title: "한국 적용 공백 벡터 산출",
      purpose: "해외 선행특허와 국내 규제·인프라·책임체계의 불일치도를 산출합니다.",
      patentLogic: "한국 적용 공백 분석부",
      inputData: ["foreignPriorArt", "koreanRegulationContext", "infrastructureContext"],
      processSteps: ["해외 선행특허 구성요소 분해", "국내 적용 조건 필드 생성", "매칭 실패 필드 계산", "불일치 필드 가중치 계산"],
      outputData: ["koreaApplicationGapVector", "mismatchFields", "domesticAdaptationOpportunity", "evidenceLedgerId"],
    };
  }

  if (stageOrder === 2 && taskOrder === 12) {
    return {
      title: "출원가치 점수 계산",
      purpose: "후보별 우선순위 점수를 산출합니다.",
      patentLogic: "후보 점수 산출부",
      inputData: ["policySignal", "publicProcurementSignal", "corporateFilingSignal", "claimCollisionScore", "koreaApplicationGapVector"],
      processSteps: ["정책 신호 점수 계산", "공공기관 실행 점수 계산", "기업출원 신호 점수 계산", "청구항 비충돌 점수 계산", "한국 적용 공백 점수 계산", "후보 우선순위 점수 산출"],
      outputData: ["priorityScore", "scoreModelVersion", "candidateRank", "currentCandidateRange", "candidatePoolTotal"],
    };
  }

  if (stageOrder === 2 && [1, 13, 20].includes(taskOrder)) {
    return {
      title: taskOrder === 1 ? "후보 데이터 객체 큐 생성" : taskOrder === 13 ? "상위 10개 추천" : "사용자 승인 대기",
      purpose: "후보의 처리 순서와 포트폴리오 순서를 생성합니다.",
      patentLogic: "후보 데이터 객체 큐 생성부",
      inputData: ["priorityScore", "userConstraintParams", "componentGraphCoverage"],
      processSteps: ["후보 우선순위 정렬", "후보 간 보완 관계 분석", "구성요소 그래프 커버리지 계산", "후보 데이터 객체 큐 생성"],
      outputData: ["candidateQueue", "portfolioOrder", "coverageIncrease", "evidenceLedgerId"],
    };
  }

  if (stageOrder === 3 && [4, 10, 11, 12].includes(taskOrder)) {
    return {
      title: "기술문제 구조화",
      purpose: "후보를 명세서의 기술문제 필드로 구조화합니다.",
      patentLogic: "명세서 생성 패키지 생성부",
      inputData: ["candidateId", "candidateName", "policyPatentImbalanceArea", "evidenceSentence"],
      processSteps: ["기술문제 추출", "해결 필요성 정리", "선행기술 한계 정리"],
      outputData: ["technicalProblem", "backgroundProblem", "evidenceSentencePointer"],
    };
  }

  if (stageOrder === 3 && [5, 6, 13, 14, 16].includes(taskOrder)) {
    return {
      title: "해결수단 구조화",
      purpose: "후보의 해결수단과 구성요소를 생성합니다.",
      patentLogic: "해결수단 구조화 모듈 + 구성요소 구조화 모듈",
      inputData: ["candidateDataObject", "claimCollisionScore", "koreaApplicationGapVector"],
      processSteps: ["해결수단 생성", "핵심 구성요소 생성", "대체 구성요소 생성", "기대효과 연결"],
      outputData: ["solutionMeans", "coreComponents", "alternativeComponents", "expectedEffects"],
    };
  }

  if (stageOrder === 3 && [20, 21, 22, 23, 24].includes(taskOrder)) {
    return {
      title: taskOrder === 23 ? "등록가능성 품질지수 산출" : taskName,
      purpose: "명세서 후보의 등록가능성 품질과 보정위험을 점검합니다.",
      patentLogic: "교차검증부 + 규칙 기반 검증 모듈",
      inputData: ["technicalProblem", "solutionMeans", "componentElements", "priorPatentReferences"],
      processSteps: ["신규성 위험 점검", "진보성 위험 점검", "청구항 충돌 위험 점검", "보정위험 점검"],
      outputData: ["rqiScore", "amendmentRisk", "claimRisk", "validationStatus"],
    };
  }

  if (stageOrder === 3 && [1, 2, 3, 27, 28, 29, 30].includes(taskOrder)) {
    return {
      title: taskOrder >= 27 ? "명세서 생성용 구조화 패키지 생성" : taskName,
      purpose: "후속 명세서 생성 시스템에 전달할 구조화 패키지를 생성합니다.",
      patentLogic: "명세서 생성 패키지 생성부",
      inputData: ["candidateId", "technicalProblem", "solutionMeans", "components", "expectedEffects", "claimCollisionScore", "koreaApplicationGapVector"],
      processSteps: ["후보 ID 연결", "기술문제 필드 생성", "해결수단 필드 생성", "구성요소 필드 생성", "기대효과 필드 생성", "근거문장 연결", "데이터 기준일 및 점수모델 버전 연결"],
      outputData: ["structuredSpecificationPackage", "specificationPackageId", "evidenceLedgerId", "approvalGateStatus"],
    };
  }

  if (stageOrder === 4 && taskOrder === 18) {
    return {
      title: "비기밀 1페이지 제안서 생성",
      purpose: "외부 공개 가능한 비기밀 기술 제안서를 생성합니다.",
      patentLogic: "기술거래 자료 생성",
      inputData: ["candidateSummary", "expectedEffects", "marketApplication", "claimScopeSummary"],
      processSteps: ["비기밀 요약 생성", "적용시장 정리", "기대효과 정리", "권리화 범위 요약"],
      outputData: ["nonConfidentialOnePager", "onePagerDocx", "onePagerPdf"],
    };
  }

  if (stageOrder === 4 && [13, 14, 16].includes(taskOrder)) {
    return {
      title: taskOrder === 14 ? "기술거래 등록 요약 생성" : taskName,
      purpose: "기술거래 플랫폼 등록용 요약자료를 생성합니다.",
      patentLogic: "기술거래·매각 자료 생성",
      inputData: ["structuredSpecificationPackage", "evidenceLedger", "priorityScore", "marketDemandSignal"],
      processSteps: ["기술개요 작성", "차별성 작성", "적용 분야 작성", "수요기관 후보 정리", "라이선싱/매각 포인트 정리"],
      outputData: ["technologyTransferSummary", "transferSummaryDocx", "transferSummaryPdf"],
    };
  }

  if (stageOrder === 4) {
    return {
      title: taskName,
      purpose: "협상용 검토자료를 생성합니다.",
      patentLogic: "IP 수익화 패키지 생성",
      inputData: ["candidateDataObject", "claimCollisionScore", "koreaApplicationGapVector", "potentialLicensees"],
      processSteps: ["수요기관 후보 정리", "라이선싱 포인트 정리", "매각 제안 논리 정리", "비기밀 공개 범위 점검"],
      outputData: ["licensingReviewMemo", "saleReviewMemo", "negotiationBriefDocx"],
    };
  }

  return null;
}

function getStageDefaultLogic(stageOrder: number) {
  if (stageOrder === 1) return "수요 신호 분석부 + 특허문헌 정규화부 + 불균형 분석부";
  if (stageOrder === 2) return "후보 점수 산출부 + 후보 데이터 객체 큐 생성부";
  if (stageOrder === 3) return "명세서 생성 패키지 생성부 + 교차검증부";
  return "기술거래·매각 자료 생성부 + IP 수익화 패키지 생성부";
}

function getDefaultProcessSteps(stageOrder: number, taskName: string) {
  if (stageOrder === 1) return ["수요 신호 수집", "특허문헌 정규화", "정책-특허 불균형 비교", `${taskName} 결과 생성`];
  if (stageOrder === 2) return ["후보 데이터 객체 로딩", "점수 필드 계산", "후보 랭킹 반영", `${taskName} 결과 생성`];
  if (stageOrder === 3) return ["후보 구조화", "명세서 필드 매핑", "등록가능성 교차검증", `${taskName} 결과 생성`];
  return ["공개 가능 정보 분류", "시장·거래 포인트 정리", "비기밀 산출물 구성", `${taskName} 결과 생성`];
}

function splitInput(input: string) {
  return input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function buildAiCheck(task: WorkflowTask, stageOrder: number) {
  return [
    "입력 데이터 누락 여부 확인",
    "이전 단계 출력과의 연결성 확인",
    `${getStageDefaultLogic(stageOrder)}와의 일치 여부 확인`,
    "작업 범위가 현재 소작업으로 제한되었는지 확인",
    "다음 소작업 입력은 승인된 출력만 사용하도록 표시",
    task.aiSelfCheck.status === "passed" ? "불확실한 항목 없음" : "불확실한 항목 재검토 필요",
    "재검토 필요 항목: 근거원장 링크와 데이터 기준일 확인",
  ];
}

function buildRuleValidation(stageOrder: number) {
  const stageSpecific =
    stageOrder === 2
      ? ["청구항 충돌도 필드 존재 여부", "한국 적용 공백 벡터 필드 존재 여부"]
      : stageOrder === 3
        ? ["기술문제 필드 존재 여부", "해결수단 필드 존재 여부"]
        : ["후보 ID 존재 여부", "근거원장 ID 존재 여부"];

  return [
    "후보 ID 존재 여부",
    "데이터 기준일 존재 여부",
    "점수모델 버전 존재 여부",
    "근거원장 ID 존재 여부",
    "이전 소작업 승인 출력 연결 여부",
    ...stageSpecific,
    "승인 게이트 상태 확인",
  ];
}

function createDownloadArtifacts(
  project: Project,
  stage: WorkflowStage,
  task: WorkflowTask,
  item: TaskCatalogItem,
  artifacts: Artifact[],
  candidates: Candidate[],
): MockDownloadArtifact[] {
  const safeName = filenameStem(item.title || task.name);
  const documentText = buildDocumentText(project, stage, task, item);
  const hasTableData = stage.order === 2 || stage.order === 4 || artifacts.some((artifact) => artifact.format === "CSV");
  const docxFilename = `${safeName || task.id}.docx`;
  const pdfFilename = `${safeName || task.id}.pdf`;
  const jsonFilename = `${safeName || task.id}-evidence-ledger.json`;

  const downloads: MockDownloadArtifact[] = [
    {
      label: "Word DOCX 다운로드",
      filename: docxFilename,
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      content: documentText,
      kind: "docx",
      enabled: true,
    },
    {
      label: "PDF 다운로드",
      filename: pdfFilename,
      mimeType: "application/pdf",
      content: documentText,
      kind: "pdf",
      enabled: true,
    },
    {
      label: "근거원장 JSON 다운로드",
      filename: jsonFilename,
      mimeType: "application/json",
      content: JSON.stringify(
        {
          projectId: project.id,
          projectTitle: project.title,
          stage: `Stage ${stage.order} / ${stage.title}`,
          taskId: task.id,
          taskName: item.title,
          evidenceLedgerId: item.evidenceLedgerId,
          dataSnapshotDate: project.dataSnapshotDate,
          scoreModelVersion: project.modelVersion,
          evidenceFields: item.evidenceFields,
          outputData: item.outputData,
        },
        null,
        2,
      ),
      kind: "json",
      enabled: true,
    },
  ];

  if (hasTableData) {
    downloads.push({
      label: "표 데이터 CSV 다운로드",
      filename: `${safeName || task.id}-table.csv`,
      mimeType: "text/csv",
      content: [
        "candidateId,rank,filingValueScore,claimCollisionRisk,koreanApplicationGap",
        ...candidates.slice(0, 10).map((candidate) =>
          [
            candidate.id,
            candidate.rank,
            candidate.filingValueScore,
            candidate.claimCollisionRisk,
            candidate.koreanApplicationGap,
          ].join(","),
        ),
      ].join("\n"),
      kind: "csv",
      enabled: true,
    });
  }

  return downloads;
}

function buildDocumentText(
  project: Project,
  stage: WorkflowStage,
  task: WorkflowTask,
  item: TaskCatalogItem,
) {
  return [
    project.title,
    "",
    `Stage: ${stage.order} / ${stage.title}`,
    `Task: ${task.order}. ${item.title}`,
    "",
    `작업 목적: ${item.purpose}`,
    `특허 기반 로직: ${item.patentLogic}`,
    "",
    "입력 데이터:",
    ...item.inputData.map((value) => `- ${value}`),
    "",
    "처리 단계:",
    ...item.processSteps.map((value) => `- ${value}`),
    "",
    "Internal process steps:",
    ...item.internalSteps.flatMap((step, index) => [
      `${index + 1}. ${step.title}`,
      `   purpose: ${step.purpose}`,
      `   detail: ${step.detail}`,
      step.needsUserInput ? `   userQuestion: ${step.userQuestion}` : null,
      step.needsUserInput ? `   scriptedAnswer: ${step.scriptedAnswer}` : null,
      step.visibleWork?.length ? `   visibleWork: ${step.visibleWork.join(" / ")}` : null,
      step.outputSummary ? `   output: ${step.outputSummary}` : null,
    ].filter(Boolean) as string[]),
    "",
    "Observable Agent Workspace trace:",
    ...item.agentTrace.map((step, index) =>
      [
        `${index + 1}. ${step.label}`,
        `   status: ${step.status}`,
        `   description: ${step.description}`,
        step.source ? `   source: ${step.source}` : null,
        step.query ? `   query: ${step.query}` : null,
        typeof step.resultCount === "number" ? `   resultCount: ${step.resultCount}` : null,
        step.formula ? `   formula: ${step.formula}` : null,
        step.output ? `   output: ${step.output}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
    ),
    "",
    "Formulas:",
    ...(item.formulas.length > 0
      ? item.formulas.flatMap((formula) => [
          `- ${formula.title}`,
          `  expression: ${formula.expression}`,
          `  result: ${formula.result}`,
        ])
      : ["- none"]),
    "",
    "Output tables:",
    ...item.outputTables.flatMap((table) => [
      `- ${table.title}`,
      `  ${table.columns.join(" | ")}`,
      ...table.rows.map((row) => `  ${row.join(" | ")}`),
    ]),
    "",
    "산출 데이터:",
    ...item.outputData.map((value) => `- ${value}`),
    "",
    "AI 자기점검 결과:",
    ...item.aiSelfCheck.map((value) => `- ${value}`),
    "",
    "규칙 기반 검증 결과:",
    ...item.ruleValidation.map((value) => `- ${value}`),
    "",
    "소작업 제어 구조:",
    "- 입력 데이터 확인",
    "- 특허 기반 처리 로직 실행",
    "- AI 자기점검",
    "- 규칙 기반 검증",
    "- 근거원장 연결",
    "- 산출물 준비",
    "- 사용자 확인 또는 다음 소작업 이동",
    "- 다음 소작업은 승인된 출력만 입력으로 사용",
    "",
    `근거원장 ID: ${item.evidenceLedgerId}`,
    `데이터 기준일: ${project.dataSnapshotDate}`,
    `점수모델 버전: ${project.modelVersion}`,
    `다음 작업: ${item.nextAction}`,
  ].join("\n");
}

async function downloadArtifact(artifact: MockDownloadArtifact) {
  const blob =
    artifact.kind === "docx"
      ? createDocxBlob(artifact.content)
      : artifact.kind === "pdf"
        ? createPdfBlob(artifact.content)
        : new Blob([artifact.content], { type: artifact.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = artifact.filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function filenameStem(value: string) {
  return value
    .replace(/[^\w가-힣]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

function createPdfBlob(text: string) {
  const escaped = text.replace(/[()\\]/g, "\\$&").split("\n").slice(0, 38);
  const lines = escaped.map((line, index) => `BT /F1 10 Tf 40 ${780 - index * 18} Td (${line}) Tj ET`).join("\n");
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj
4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
5 0 obj << /Length ${lines.length} >> stream
${lines}
endstream endobj
xref
0 6
0000000000 65535 f
trailer << /Root 1 0 R /Size 6 >>
startxref
0
%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

function createDocxBlob(text: string) {
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${text
      .split("\n")
      .map((line) => `<w:p><w:r><w:t xml:space="preserve">${escapeXml(line || " ")}</w:t></w:r></w:p>`)
      .join("")}
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>
  </w:body>
</w:document>`;
  const files = [
    {
      name: "[Content_Types].xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    },
    {
      name: "_rels/.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    },
    { name: "word/document.xml", content: documentXml },
  ];
  return new Blob([zipStore(files)], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function zipStore(files: Array<{ name: string; content: string }>) {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  files.forEach((file) => {
    const name = encoder.encode(file.name);
    const data = encoder.encode(file.content);
    const crc = crc32(data);
    const local = new Uint8Array(30 + name.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(8, 0, true);
    view.setUint16(10, 0, true);
    view.setUint32(14, crc, true);
    view.setUint32(18, data.length, true);
    view.setUint32(22, data.length, true);
    view.setUint16(26, name.length, true);
    local.set(name, 30);
    chunks.push(local, data);

    const directory = new Uint8Array(46 + name.length);
    const dirView = new DataView(directory.buffer);
    dirView.setUint32(0, 0x02014b50, true);
    dirView.setUint16(4, 20, true);
    dirView.setUint16(6, 20, true);
    dirView.setUint16(10, 0, true);
    dirView.setUint16(12, 0, true);
    dirView.setUint32(16, crc, true);
    dirView.setUint32(20, data.length, true);
    dirView.setUint32(24, data.length, true);
    dirView.setUint16(28, name.length, true);
    dirView.setUint32(42, offset, true);
    directory.set(name, 46);
    central.push(directory);
    offset += local.length + data.length;
  });

  const centralOffset = offset;
  const centralSize = central.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, centralOffset, true);

  const total = [...chunks, ...central, end];
  const bytes = new Uint8Array(total.reduce((sum, item) => sum + item.length, 0));
  let position = 0;
  total.forEach((item) => {
    bytes.set(item, position);
    position += item.length;
  });
  return bytes;
}

function crc32(data: Uint8Array) {
  let crc = -1;
  for (let i = 0; i < data.length; i += 1) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ data[i]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();
