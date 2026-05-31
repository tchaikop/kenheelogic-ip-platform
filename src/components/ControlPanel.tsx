import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";
import type { Artifact, Candidate, Project, WorkflowStage, WorkflowTask } from "../types/workflow";
import { OpenKitchenModal } from "./OpenKitchenModal";
import { statusClass, statusLabel } from "./statusStyles";

type PanelTab = "detail" | "aiCheck" | "ruleCheck" | "download";
type InternalProcessStatus = "pending" | "running" | "completed" | "waiting_user" | "blocked";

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
  aiSelfCheck: string[];
  ruleValidation: string[];
  internalSteps: InternalProcessStep[];
  evidenceLedgerId: string;
  nextAction: string;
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

interface DownloadArtifact {
  label: string;
  filename: string;
  mimeType: string;
  content: string;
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
  autoOpenKitchenEnabled?: boolean;
  forcedInternalStepId?: string | null;
  forcedOpenKitchenStepId?: string | null;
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
  autoOpenKitchenEnabled = false,
  forcedInternalStepId = null,
  forcedOpenKitchenStepId = null,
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

  const taskArtifacts = useMemo(
    () => artifacts.filter((artifact) => task.artifactIds.includes(artifact.id)),
    [artifacts, task.artifactIds],
  );

  const catalogItem = useMemo(
    () => buildTaskCatalogItem(stage, task, taskDetail, candidates),
    [stage, task, taskDetail, candidates],
  );

  const questionForThisTask =
    activeQuestionPrompt?.taskId === task.id ? activeQuestionPrompt : null;
  const questionWaiting = questionForThisTask?.status === "waiting";
  const openKitchenStep = activeOpenKitchenStepId
    ? catalogItem.internalSteps.find((step) => step.id === activeOpenKitchenStepId) ?? null
    : null;
  const openKitchenAnswer = openKitchenStep
    ? questionAnswers[getQuestionKey(task.id, openKitchenStep.id)]
    : undefined;

  const downloadArtifacts = useMemo(
    () => createDownloadArtifacts(project, stage, task, catalogItem, taskArtifacts, candidates),
    [project, stage, task, catalogItem, taskArtifacts, candidates],
  );

  useEffect(() => {
    if (!drawerOpen || !autoCycle || !forcedInternalStepId) return;
    const forcedStep = catalogItem.internalSteps.find((step) => step.id === forcedInternalStepId);
    if (!forcedStep) return;

    setSelectedInternalStepId(forcedStep.id);
    const forcedCursor = catalogItem.internalSteps.findIndex((step) => step.id === forcedStep.id);
    if (forcedCursor >= 0) setTraceCursor(forcedCursor);
  }, [autoCycle, catalogItem.internalSteps, drawerOpen, forcedInternalStepId]);

  useEffect(() => {
    if (!drawerOpen || !autoCycle || !autoOpenKitchenEnabled || !forcedOpenKitchenStepId) return;
    const forcedStep = catalogItem.internalSteps.find((step) => step.id === forcedOpenKitchenStepId);
    if (!forcedStep) return;

    setSelectedInternalStepId(forcedStep.id);
    setActiveOpenKitchenStepId(forcedStep.id);
    const forcedCursor = catalogItem.internalSteps.findIndex((step) => step.id === forcedStep.id);
    if (forcedCursor >= 0) setTraceCursor(forcedCursor);
  }, [autoCycle, autoOpenKitchenEnabled, catalogItem.internalSteps, drawerOpen, forcedOpenKitchenStepId]);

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
        "특허 검색 범위를 넓게 유지할까요, 아니면 국내 적용 가능성과 등록가능성을 우선해 좁힐까요?",
      scriptedAnswer: step.scriptedAnswer,
    });
  };

  useEffect(() => {
    if (!drawerOpen) return;

    setActiveTab("detail");
    setTaskPhase("detail");
    setTraceCursor(0);
    setSelectedInternalStepId(null);
    setActiveOpenKitchenStepId(null);

    if (!autoCycle) return;

    const timers = [
      window.setTimeout(() => {
        setActiveTab("aiCheck");
        setTaskPhase("aiCheck");
      }, task.id === "stage-1-task-9" ? 15000 : captureMode ? 2300 : 900),
      window.setTimeout(() => {
        setActiveTab("ruleCheck");
        setTaskPhase("ruleCheck");
      }, task.id === "stage-1-task-9" ? 17500 : captureMode ? 3600 : 1750),
      window.setTimeout(() => {
        setActiveTab("download");
        setTaskPhase("download");
      }, task.id === "stage-1-task-9" ? 19800 : captureMode ? 4850 : 2650),
    ];

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [autoCycle, captureMode, drawerOpen, stage.id, task.id]);

  useEffect(() => {
    if (!drawerOpen) return;
    if (!autoCycle) return;
    if (questionWaiting) return;

    const maxCursor = Math.max(0, catalogItem.internalSteps.length - 1);
    const timer = window.setInterval(() => {
      setTraceCursor((current) => (current >= maxCursor ? current : current + 1));
    }, task.id === "stage-1-task-9" ? 1250 : captureMode ? 650 : 520);

    return () => window.clearInterval(timer);
  }, [autoCycle, captureMode, catalogItem.internalSteps.length, drawerOpen, questionWaiting, task.id]);

  useEffect(() => {
    if (!drawerOpen) return;

    const currentStep = catalogItem.internalSteps[Math.min(traceCursor, catalogItem.internalSteps.length - 1)];
    if (!currentStep) return;

    setSelectedInternalStepId((selected) => (autoCycle ? currentStep.id : selected ?? currentStep.id));

    if (autoCycle && autoOpenKitchenEnabled && !forcedOpenKitchenStepId) {
      setActiveOpenKitchenStepId(currentStep.id);
    }

    if (autoCycle && !autoOpenKitchenEnabled && !forcedOpenKitchenStepId) {
      setActiveOpenKitchenStepId(null);
    }

    if (autoCycle && currentStep.needsUserInput) {
      requestQuestionForStep(currentStep);
    }
  }, [autoCycle, autoOpenKitchenEnabled, catalogItem.internalSteps, drawerOpen, forcedOpenKitchenStepId, questionAnswers, questionForThisTask, task.id, traceCursor]);

  if (!drawerOpen) return null;

  const phaseIndex = tabs.findIndex((tab) => tab.id === taskPhase);
  const downloadReady = activeTab === "download" || phaseIndex >= tabs.findIndex((tab) => tab.id === "download");

  return (
    <>
      <aside
        data-interactive-zone="task-drawer"
        data-capture-focus="drawer"
        data-task-drawer="compact"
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
          Drawer는 소작업 선택과 검증 상태만 관리합니다. 세부 검색식, 계산식, 표, 명세서 초안, 거래 패키지는 Open Kitchen 작업실에서 확인합니다.
        </div>

        <div className="rounded-md border border-cyan-700/20 bg-white/80 p-3 text-sm">
          {activeTab === "detail" && (
            <DetailTab
              item={catalogItem}
              task={task}
              traceCursor={traceCursor}
              selectedInternalStepId={selectedInternalStepId}
              activeQuestionPrompt={questionForThisTask}
              questionAnswers={questionAnswers}
              onSelectInternalStep={(step) => {
                setSelectedInternalStepId(step.id);
                setActiveOpenKitchenStepId(step.id);
                const nextCursor = catalogItem.internalSteps.findIndex((item) => item.id === step.id);
                if (nextCursor >= 0) setTraceCursor(nextCursor);
                requestQuestionForStep(step);
              }}
            />
          )}
          {activeTab === "aiCheck" && (
            <Checklist title="AI 자기점검 결과" status="통과" items={catalogItem.aiSelfCheck} />
          )}
          {activeTab === "ruleCheck" && (
            <Checklist title="규칙 기반 검증 결과" status="통과" items={catalogItem.ruleValidation} />
          )}
          {activeTab === "download" && (
            <DownloadsTab artifacts={downloadArtifacts} downloadReady={downloadReady} />
          )}
        </div>

        {questionForThisTask?.status === "waiting" && <AIQuestionPopup prompt={questionForThisTask} />}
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
  activeQuestionPrompt,
  questionAnswers,
  onSelectInternalStep,
}: {
  item: TaskCatalogItem;
  task: WorkflowTask;
  traceCursor: number;
  selectedInternalStepId: string | null;
  activeQuestionPrompt: ActiveQuestionPrompt | null;
  questionAnswers: Record<string, string>;
  onSelectInternalStep: (step: InternalProcessStep) => void;
}) {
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
        taskId={task.id}
        activeQuestionPrompt={activeQuestionPrompt}
        questionAnswers={questionAnswers}
        onSelectStep={onSelectInternalStep}
      />
      <div className="rounded-md border border-cyan-700/15 bg-cyan-50/75 px-3 py-2 text-xs text-slate-700">
        하위작업을 클릭하면 독립 Open Kitchen 작업실이 화면 위에 열립니다. Drawer 내부에는 긴 작업 로그와 표를 붙이지 않습니다.
      </div>
      <div className="grid gap-2 rounded-md border border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-700">
        <div className="font-semibold text-slate-950">다음 이동</div>
        <div>{item.nextAction}</div>
        <div className="text-slate-500">근거원장 ID: {item.evidenceLedgerId}</div>
      </div>
    </div>
  );
}

function NestedProcessWorkspace({
  steps,
  cursor,
  selectedStepId,
  activeQuestionPrompt,
  questionAnswers,
  onSelectStep,
}: {
  steps: InternalProcessStep[];
  cursor: number;
  selectedStepId: string | null;
  taskId: string;
  activeQuestionPrompt: ActiveQuestionPrompt | null;
  questionAnswers: Record<string, string>;
  onSelectStep: (step: InternalProcessStep) => void;
}) {
  const stepRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const enrichedSteps = steps.map((step, index) => {
    const answered = Boolean(questionAnswers[getQuestionKey(activeQuestionPrompt?.taskId ?? "", step.id)]);
    return {
      ...step,
      status:
        index < cursor || answered
          ? "completed"
          : index === cursor
            ? activeQuestionPrompt?.status === "waiting" &&
              activeQuestionPrompt.internalStepId === step.id
              ? "waiting_user"
              : "running"
            : step.status,
    } satisfies InternalProcessStep;
  });
  const selectedStep =
    enrichedSteps.find((step) => step.id === selectedStepId) ??
    enrichedSteps[Math.min(cursor, Math.max(enrichedSteps.length - 1, 0))];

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
            Open Kitchen Launcher
          </div>
          <div className="text-sm font-semibold text-white">소작업 내부 처리 단계</div>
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
              <span className="rounded border border-cyan-300/25 bg-cyan-300/10 px-1.5 py-0.5 text-[10px] text-cyan-100">
                열기
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function AIQuestionPopup({ prompt }: { prompt: ActiveQuestionPrompt }) {
  return (
    <div className="fixed inset-x-4 bottom-28 z-[90] mx-auto max-w-md rounded-2xl border border-amber-300/90 bg-white p-4 text-slate-950 shadow-[0_24px_80px_rgba(15,23,42,0.45),0_0_44px_rgba(251,191,36,0.3)]">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-amber-300 bg-amber-100 text-amber-800 shadow-[0_0_22px_rgba(251,191,36,0.35)]">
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
      <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-black text-amber-900">
        AI 작업 질문 · 하단 입력창 답변 대기
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-800">{prompt.question}</p>
      <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
        아래 입력창에 답변하면 현재 작업에 반영됩니다.
      </div>
    </div>
  );
}

function Checklist({ title, status, items }: { title: string; status: string; items: string[] }) {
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

function DownloadsTab({ artifacts, downloadReady }: { artifacts: DownloadArtifact[]; downloadReady: boolean }) {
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

function createStep(
  id: string,
  title: string,
  purpose: string,
  detail: string,
  options: Partial<InternalProcessStep> = {},
): InternalProcessStep {
  const questionDefaults: Partial<InternalProcessStep> =
    id === "one-pager" || id === "confidentiality-split"
      ? {
          needsUserInput: true,
          userQuestion: "외부 제안서에는 어느 정도까지 기술 구성을 공개할까요?",
          scriptedAnswer: "비기밀 공개형으로 유지하고, 핵심 청구항 구조는 보호 정보로 분리해줘.",
        }
      : {};

  return {
    id,
    title,
    purpose,
    status: "pending",
    detail,
    ...questionDefaults,
    ...options,
    ...getStage4QuestionDefaults(id),
  };
}

function getStage4QuestionDefaults(id: string): Partial<InternalProcessStep> {
  if (id === "confidentiality-split") {
    return {
      needsUserInput: true,
      userQuestion:
        "외부 제안서에는 어느 정도까지 기술 구성을 공개할까요? 비기밀 효과 중심으로만 공개할까요, 아니면 적용시장과 핵심 구성 일부까지 포함할까요?",
      scriptedAnswer:
        "비기밀 효과와 적용시장 중심으로 공개하고, 핵심 구성은 보호 정보로 분리해줘.",
    };
  }

  if (id === "one-pager") {
    return {
      needsUserInput: true,
      userQuestion:
        "1페이지 제안서는 기술 깊이를 강조할까요, 아니면 시장성과 협업 가능성을 더 강조할까요?",
      scriptedAnswer:
        "시장성과 협업 가능성을 우선 강조하고, 기술 깊이는 비기밀 범위 안에서만 정리해줘.",
    };
  }

  return {};
}

function buildTaskCatalogItem(
  stage: WorkflowStage,
  task: WorkflowTask,
  legacy: LegacyTaskDetail | undefined,
  candidates: Candidate[],
): TaskCatalogItem {
  return {
    id: task.id,
    stageId: task.stageId,
    order: task.order,
    label: task.name,
    title: legacy?.drawerTitle ?? task.name,
    purpose: legacy?.purpose ?? task.purpose,
    aiSelfCheck: buildAiCheck(stage, task),
    ruleValidation: buildRuleValidation(stage, task),
    internalSteps: buildInternalSteps(stage, task, candidates),
    evidenceLedgerId: legacy?.evidenceLedgerId ?? task.evidenceLedgerStatus,
    nextAction: task.nextAction,
  };
}

function buildInternalSteps(stage: WorkflowStage, task: WorkflowTask, candidates: Candidate[]): InternalProcessStep[] {
  if (stage.order === 1) {
    const searchSteps = [
      createStep(
        "ko-query",
        "한국어 검색식 생성",
        "KIPRIS 검색에 사용할 한국어 검색식을 만듭니다.",
        "정책 신호, 기술 키워드, 제외 키워드를 결합해 한국어 검색식을 구성합니다.",
      ),
      createStep(
        "en-query",
        "영어 검색식 생성",
        "Google Patents, USPTO, Espacenet, J-PlatPat 검색식을 만듭니다.",
        "영문 확장 키워드와 제외 키워드를 구성해 해외 문헌 후보를 수집할 준비를 합니다.",
      ),
      createStep(
        "ipc-cpc",
        "IPC/CPC 후보 생성",
        "분류코드 후보를 좁혀 검색 범위를 안정화합니다.",
        "B64F, G08G, G05D 계열을 중심으로 UAM·교통관리·제어 기술의 검색 분류를 구성합니다.",
      ),
      createStep(
        "kipris",
        "KIPRIS 자료 수집",
        "국내 공개특허와 등록특허를 수집합니다.",
        "국내 선행문헌을 수집하고 중복 후보를 정리합니다.",
      ),
      createStep(
        "google-patents",
        "Google Patents 자료 수집",
        "글로벌 문헌 후보를 넓게 확보합니다.",
        "영문 검색식을 적용해 미국·유럽·일본·국제 공개문헌 후보를 수집합니다.",
      ),
      createStep(
        "uspto",
        "USPTO 자료 수집",
        "미국 공개문헌과 대표 청구항 후보를 확인합니다.",
        "미국 문헌의 대표 청구항과 구성요소를 확인해 청구항 충돌 가능성을 줄입니다.",
      ),
      createStep(
        "espacenet",
        "Espacenet 자료 수집",
        "유럽 문헌과 패밀리 관계를 확인합니다.",
        "유럽 공개문헌과 특허 패밀리 관계를 확인해 중복 문헌을 줄입니다.",
      ),
      createStep(
        "jplatpat",
        "J-PlatPat 자료 수집",
        "일본 공개문헌 후보를 보완합니다.",
        "일본 문헌 후보를 확인해 동아시아 권리화 공백을 비교합니다.",
      ),
      createStep(
        "literature-candidates",
        "문헌 후보 표 구성",
        "수집 문헌을 대표 후보 표로 정리합니다.",
        "문헌번호, 출원인, 공개일, 제목, 국가, 관련도, 대표 청구항 후보를 표로 정리합니다.",
      ),
      createStep(
        "search-intent-check",
        "검색 범위 의도 확인",
        "사용자의 권리화 의도를 확인해 검색 범위를 조정합니다.",
        "후보를 많이 확보할지, 국내 적용 가능성과 등록가능성을 우선할지 확인합니다.",
        {
          needsUserInput: true,
          userQuestion:
            "특허 검색 범위를 넓게 유지해 후보를 많이 확보할까요, 아니면 국내 적용 가능성과 등록가능성을 우선해서 좁힐까요?",
          scriptedAnswer: "한국 적용 가능성과 등록가능성을 우선해서 정밀하게 좁혀줘.",
        },
      ),
      createStep(
        "family-normalize",
        "특허 패밀리 정규화",
        "중복 문헌과 패밀리 관계를 정리합니다.",
        "동일 패밀리 문헌을 묶고 대표 문헌과 대표 청구항 후보를 선출합니다.",
      ),
      createStep(
        "representative-claim",
        "대표 청구항 선출",
        "구성요소 비교에 사용할 대표 청구항을 정합니다.",
        "대표 청구항에서 기능요소, 수단요소, 데이터요소, 조건요소, 효과요소를 추출합니다.",
      ),
      createStep(
        "evidence-ledger",
        "근거원장 연결",
        "검색식, 문헌, 기준일, 판단 근거를 원장에 연결합니다.",
        "검색식 버전, 데이터 기준일, 수집 출처, 판단 근거를 evidence ledger에 연결합니다.",
      ),
    ];

    return task.id === "stage-1-task-9" ? searchSteps : searchSteps.slice(0, 5);
  }

  if (stage.order === 2) {
    return [
      createStep(
        "candidate-load",
        "후보군 불러오기",
        "Stage 1에서 만든 후보군을 순위 산출 입력으로 불러옵니다.",
        `현재 후보 범위는 ${candidates[0]?.currentCandidateRange ?? "10/137"} 기준으로 정리합니다.`,
      ),
      createStep(
        "claim-collision",
        "청구항 충돌도 산출",
        "대표 청구항과 후보 구성요소의 충돌 위험을 계산합니다.",
        "직접 충돌, 부분 충돌, 비충돌, 회피 가능성을 구분해 청구항 비충돌 점수로 변환합니다.",
        {
          formulas: [
            {
              title: "청구항 비충돌 점수",
              expression: "claimNonCollisionScore = 100 - directCollisionPenalty - partialCollisionPenalty",
              result: "현재 후보의 청구항 비충돌 점수: 68 / 100",
            },
          ],
        },
      ),
      createStep(
        "korea-gap",
        "한국 적용 공백 벡터 산출",
        "국내 규제·인프라 조건과 해외 선행기술의 불일치 영역을 계산합니다.",
        "정책 신호, 공공발주, 기업출원, 국내 인프라 조건을 비교해 한국 적용 공백 벡터를 산출합니다.",
      ),
      createStep(
        "priority-score",
        "출원가치 점수 계산",
        "정책·발주·기업출원·청구항 비충돌·한국 적용 공백을 합산합니다.",
        "후보별 우선순위 점수를 계산하고 출원 순서를 추천합니다.",
        {
          formulas: [
            {
              title: "출원가치 점수",
              expression:
                "priorityScore = policySignal*0.25 + procurement*0.20 + corporateFiling*0.15 + nonCollision*0.25 + koreaGap*0.15",
              result: "현재 후보의 우선순위 점수: 83 / 100",
            },
          ],
        },
      ),
      createStep(
        "ranking-table",
        "후보 랭킹표 생성",
        "후보 10개 단위의 우선순위 표를 만듭니다.",
        "핵심 후보, 보완 후보, 우회 차단 후보를 구분해 다음 승인 게이트로 넘깁니다.",
      ),
      createStep(
        "ledger-save",
        "점수 근거 저장",
        "점수 모델 버전과 후보별 판단 근거를 저장합니다.",
        "점수 근거, 계산식, 기준일, 후보 상태를 근거원장에 연결합니다.",
      ),
    ];
  }

  if (stage.order === 3) {
    return [
      createStep(
        "technical-problem",
        "기술문제 구조화",
        "특허 공백 후보를 명세서의 기술문제로 변환합니다.",
        "정책-특허 불균형 영역을 명세서의 배경기술·해결과제 문장으로 구조화합니다.",
      ),
      createStep(
        "solution-means",
        "해결수단·구성요소 구조화",
        "핵심 구성요소와 대체 구성요소를 정리합니다.",
        "기능요소, 수단요소, 데이터요소, 조건요소, 효과요소를 명세서 필드로 배치합니다.",
      ),
      createStep(
        "claim-direction",
        "청구항 방향 설정",
        "독립항과 종속항의 권리범위를 설계합니다.",
        "시스템 청구항을 중심으로 넓게 잡고, 데이터 처리 조건과 검증 조건은 종속항으로 분리합니다.",
        {
          needsUserInput: true,
          userQuestion: "권리범위를 넓게 잡을까요, 아니면 등록가능성을 우선해 더 좁게 잡을까요?",
          scriptedAnswer: "독립항은 넓게 잡고, 등록가능성 보강은 종속항으로 분리해줘.",
        },
      ),
      createStep(
        "rqi",
        "등록가능성 품질지수 산출",
        "신규성·진보성·명확성·보정안정성을 점검합니다.",
        "선행문헌 대비 차별 구성과 보정 가능성을 점수화해 명세서 품질을 검증합니다.",
      ),
      createStep(
        "spec-package",
        "명세서 구조화 패키지 생성",
        "명세서 자동 생성에 넘길 구조화 입력을 만듭니다.",
        "기술문제, 해결수단, 구성요소, 효과, 청구항 방향, 도면 계획을 하나의 패키지로 묶습니다.",
      ),
    ];
  }

  return [
    createStep(
      "confidentiality-split",
      "공개 가능 범위 분류",
      "기술거래 전에 비기밀 공개 정보와 보호 정보를 나눕니다.",
      "권리화 전 노출하면 안 되는 구성과 공개 가능한 문제·효과·시장 정보를 분리합니다.",
    ),
    createStep(
      "market-fit",
      "적용시장·수요처 정리",
      "기술거래 후보 시장과 수요처를 정리합니다.",
      "공공기관, 플랫폼 사업자, 지자체 실증사업, 관련 기업 후보를 시장 적합도 기준으로 정리합니다.",
    ),
    createStep(
      "one-pager",
      "비기밀 1페이지 제안서 생성",
      "외부 전달용 비기밀 요약자료를 만듭니다.",
      "기술문제, 해결효과, 적용시장, 협업 제안, 연락 흐름을 1페이지 구조로 정리합니다.",
    ),
    createStep(
      "transfer-package",
      "기술거래 패키지 구성",
      "거래·라이선싱 검토자료를 묶습니다.",
      "비기밀 요약, 수요처 후보, 적용시장, 권리범위, 다운로드 산출물을 기술거래 패키지로 구성합니다.",
    ),
    createStep(
      "artifact-ready",
      "거래 산출물 준비",
      "DOCX, PDF, JSON 산출물을 준비합니다.",
      "기술거래 요약자료와 근거원장 요약을 다운로드 가능 상태로 정리합니다.",
    ),
  ];
}

function buildAiCheck(stage: WorkflowStage, task: WorkflowTask): string[] {
  const taskItems = task.aiSelfCheck.items.length > 0 ? task.aiSelfCheck.items : [];
  const common = [
    "사용자 입력 의도와 현재 소작업 목적이 일치하는지 확인",
    "이전 단계 산출물과 현재 입력 필드의 연결성 확인",
    "근거원장에 남길 기준일·모델 버전·판단 근거 확인",
  ];

  if (stage.order === 1) {
    return [...common, "검색식 확장·제외 키워드가 특허 공백 분석 목적을 벗어나지 않는지 확인", ...taskItems].slice(0, 6);
  }

  if (stage.order === 3) {
    return [...common, "청구항 방향과 명세서 구성요소가 등록가능성 중심으로 정렬되는지 확인", ...taskItems].slice(0, 6);
  }

  return [...common, ...taskItems].slice(0, 6);
}

function buildRuleValidation(stage: WorkflowStage, task: WorkflowTask): string[] {
  const taskItems = task.ruleValidation.items.length > 0 ? task.ruleValidation.items : [];
  const common = [
    "필수 입력 필드 누락 여부 확인",
    "근거원장 ID와 산출물 ID 연결 확인",
    "DOCX 주요 산출물 생성 조건 확인",
  ];

  if (stage.order === 2) {
    return [...common, "점수 계산식 가중치 합계와 후보 정렬 기준 확인", ...taskItems].slice(0, 6);
  }

  if (stage.order === 4) {
    return [...common, "비기밀 공개 범위와 거래자료 노출 위험 확인", ...taskItems].slice(0, 6);
  }

  return [...common, ...taskItems].slice(0, 6);
}

function createDownloadArtifacts(
  project: Project,
  stage: WorkflowStage,
  task: WorkflowTask,
  item: TaskCatalogItem,
  taskArtifacts: Artifact[],
  candidates: Candidate[],
): DownloadArtifact[] {
  const fallback = [
    {
      label: `${stage.title} 작업 요약 DOCX`,
      filename: `${task.id}-work-summary.docx`,
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      content: buildArtifactText(project, stage, task, item, candidates),
      enabled: true,
    },
    {
      label: `${stage.title} 근거원장 JSON`,
      filename: `${task.id}-evidence-ledger.json`,
      mimeType: "application/json",
      content: JSON.stringify(
        {
          projectId: project.id,
          stageId: stage.id,
          taskId: task.id,
          evidenceLedgerId: item.evidenceLedgerId,
          dataSnapshotDate: project.dataSnapshotDate,
          modelVersion: project.modelVersion,
        },
        null,
        2,
      ),
      enabled: true,
    },
  ];

  if (taskArtifacts.length === 0) return fallback;

  return taskArtifacts.map((artifact) => ({
    label: `${artifact.name} · ${artifact.format}`,
    filename: artifact.path.split("/").pop() ?? `${artifact.id}.${artifact.format.toLowerCase()}`,
    mimeType: getMimeType(artifact.format),
    content: buildArtifactText(project, stage, task, item, candidates),
    enabled: artifact.status !== "planned",
  }));
}

function buildArtifactText(
  project: Project,
  stage: WorkflowStage,
  task: WorkflowTask,
  item: TaskCatalogItem,
  candidates: Candidate[],
) {
  const topCandidate = candidates[0];
  return [
    project.title,
    `Stage ${stage.order}: ${stage.title}`,
    `Task ${task.order}: ${task.name}`,
    `Purpose: ${item.purpose}`,
    `Evidence Ledger: ${item.evidenceLedgerId}`,
    topCandidate ? `Top Candidate: ${topCandidate.name} / Score ${topCandidate.filingValueScore}` : "Top Candidate: pending",
    `Next Action: ${item.nextAction}`,
  ].join("\n");
}

function downloadArtifact(artifact: DownloadArtifact) {
  const blob = new Blob([artifact.content], { type: artifact.mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = artifact.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function getMimeType(format: Artifact["format"]) {
  switch (format) {
    case "DOCX":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    case "PDF":
      return "application/pdf";
    case "JSON":
      return "application/json";
    case "CSV":
      return "text/csv";
    case "TXT":
      return "text/plain";
    case "ZIP":
      return "application/zip";
    default:
      return "text/plain";
  }
}

function getQuestionKey(taskId: string, internalStepId: string) {
  return `${taskId}:${internalStepId}`;
}
