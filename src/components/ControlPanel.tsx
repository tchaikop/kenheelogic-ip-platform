import { useEffect, useMemo, useRef, useState } from "react";
import {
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
  const [activeWorkbenchStepId, setActiveWorkbenchStepId] = useState<string | null>(null);

  const taskArtifacts = useMemo(
    () => artifacts.filter((artifact) => task.artifactIds.includes(artifact.id)),
    [artifacts, task.artifactIds],
  );

  const catalogItem = useMemo(
    () => buildTaskCatalogItem(stage, task, taskDetail, candidates),
    [stage, task, taskDetail, candidates],
  );

  const questionForThisTask = activeQuestionPrompt?.taskId === task.id ? activeQuestionPrompt : null;
  const workbenchStep = activeWorkbenchStepId
    ? catalogItem.internalSteps.find((step) => step.id === activeWorkbenchStepId) ?? null
    : null;
  const workbenchAnswer = workbenchStep ? questionAnswers[getQuestionKey(task.id, workbenchStep.id)] : undefined;
  const collaborationActive = Boolean(activeWorkbenchStepId) || Boolean(questionForThisTask);

  const downloadArtifacts = useMemo(
    () => createDownloadArtifacts(project, stage, task, catalogItem, taskArtifacts, candidates),
    [project, stage, task, catalogItem, taskArtifacts, candidates],
  );

  const requestQuestionForStep = (step: InternalProcessStep) => {
    if (!step.needsUserInput) return;
    const answerKey = getQuestionKey(task.id, step.id);
    if (questionAnswers[answerKey]) return;
    if (
      questionForThisTask?.taskId === task.id &&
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
    setActiveWorkbenchStepId(null);
  }, [drawerOpen, stage.id, task.id]);

  useEffect(() => {
    if (!drawerOpen || !autoCycle || !forcedInternalStepId) return;
    const forcedStep = catalogItem.internalSteps.find((step) => step.id === forcedInternalStepId);
    if (!forcedStep) return;

    setSelectedInternalStepId(forcedStep.id);
    const forcedCursor = catalogItem.internalSteps.findIndex((step) => step.id === forcedStep.id);
    if (forcedCursor >= 0) setTraceCursor(forcedCursor);
  }, [autoCycle, catalogItem.internalSteps, drawerOpen, forcedInternalStepId]);

  useEffect(() => {
    if (!drawerOpen || !autoCycle) return;

    if (autoOpenKitchenEnabled && forcedOpenKitchenStepId) {
      const forcedStep = catalogItem.internalSteps.find((step) => step.id === forcedOpenKitchenStepId);
      if (!forcedStep) return;
      setSelectedInternalStepId(forcedStep.id);
      setActiveWorkbenchStepId(forcedStep.id);
      const forcedCursor = catalogItem.internalSteps.findIndex((step) => step.id === forcedStep.id);
      if (forcedCursor >= 0) setTraceCursor(forcedCursor);
      return;
    }

    if (!autoOpenKitchenEnabled && activeWorkbenchStepId) {
      setActiveWorkbenchStepId(null);
    }
  }, [autoCycle, autoOpenKitchenEnabled, catalogItem.internalSteps, drawerOpen, forcedOpenKitchenStepId, activeWorkbenchStepId]);

  useEffect(() => {
    if (!drawerOpen || !autoCycle) return;
    if (collaborationActive) return;

    const timers = [
      window.setTimeout(() => {
        setActiveTab("aiCheck");
        setTaskPhase("aiCheck");
      }, captureMode ? 2300 : 1200),
      window.setTimeout(() => {
        setActiveTab("ruleCheck");
        setTaskPhase("ruleCheck");
      }, captureMode ? 3600 : 2300),
      window.setTimeout(() => {
        setActiveTab("download");
        setTaskPhase("download");
      }, captureMode ? 4850 : 3400),
    ];

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [autoCycle, captureMode, collaborationActive, drawerOpen, stage.id, task.id]);

  useEffect(() => {
    if (!drawerOpen || !autoCycle) return;
    if (collaborationActive) return;
    if (forcedInternalStepId) return;

    const maxCursor = Math.max(0, catalogItem.internalSteps.length - 1);
    const timer = window.setInterval(() => {
      setTraceCursor((current) => (current >= maxCursor ? current : current + 1));
    }, captureMode ? 650 : 700);

    return () => window.clearInterval(timer);
  }, [autoCycle, captureMode, catalogItem.internalSteps.length, collaborationActive, drawerOpen, forcedInternalStepId]);

  useEffect(() => {
    if (!drawerOpen) return;
    const currentStep = catalogItem.internalSteps[Math.min(traceCursor, catalogItem.internalSteps.length - 1)];
    if (!currentStep) return;

    setSelectedInternalStepId((selected) => (autoCycle ? currentStep.id : selected ?? currentStep.id));

    if (autoCycle && !collaborationActive && !forcedInternalStepId && currentStep.needsUserInput) {
      requestQuestionForStep(currentStep);
    }
  }, [autoCycle, catalogItem.internalSteps, collaborationActive, drawerOpen, forcedInternalStepId, questionAnswers, questionForThisTask, task.id, traceCursor]);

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
          collaborationActive ? "ring-2 ring-fuchsia-300/50" : "",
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
                  {selected && !collaborationActive && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {!selected && (completed || ready) && <Check className="h-3.5 w-3.5" />}
                  {tab.label}
                </span>
                <span className="text-[10px] opacity-75">
                  {collaborationActive && selected ? "paused" : selected ? "active" : completed || ready ? "completed" : "pending"}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mb-3 rounded-md border border-cyan-700/15 bg-white/70 px-3 py-2 text-xs text-slate-700">
          {collaborationActive
            ? "세부 작업실과 AI 협의가 진행 중입니다. 이 동안 작업상세창은 현재 소작업 위치를 유지합니다."
            : "Drawer는 소작업 선택과 검증 상태를 관리합니다. 세부 검색식, 계산식, 표, 명세서 초안, 거래 패키지는 작업실에서 확인합니다."}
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
                setActiveWorkbenchStepId(step.id);
                const nextCursor = catalogItem.internalSteps.findIndex((item) => item.id === step.id);
                if (nextCursor >= 0) setTraceCursor(nextCursor);
                requestQuestionForStep(step);
              }}
            />
          )}
          {activeTab === "aiCheck" && <Checklist title="AI 자기점검 결과" status="통과" items={catalogItem.aiSelfCheck} />}
          {activeTab === "ruleCheck" && <Checklist title="규칙 기반 검증 결과" status="통과" items={catalogItem.ruleValidation} />}
          {activeTab === "download" && <DownloadsTab artifacts={downloadArtifacts} downloadReady={downloadReady} />}
        </div>
      </aside>

      <OpenKitchenModal
        open={activeWorkbenchStepId !== null}
        step={workbenchStep}
        answer={workbenchAnswer}
        waitingForAnswer={
          questionForThisTask?.status === "waiting" &&
          questionForThisTask.internalStepId === workbenchStep?.id
        }
        onClose={() => setActiveWorkbenchStepId(null)}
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
  taskId,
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
  const selectedStepIdRef = selectedStepId ?? steps[Math.min(cursor, Math.max(steps.length - 1, 0))]?.id;
  const enrichedSteps = steps.map((step, index) => {
    const answered = Boolean(questionAnswers[getQuestionKey(taskId, step.id)]);
    return {
      ...step,
      status:
        answered || index < cursor
          ? "completed"
          : index === cursor
            ? activeQuestionPrompt?.status === "waiting" && activeQuestionPrompt.internalStepId === step.id
              ? "waiting_user"
              : "running"
            : "pending",
    } satisfies InternalProcessStep;
  });
  const selectedStep = enrichedSteps.find((step) => step.id === selectedStepIdRef) ?? enrichedSteps[0];

  useEffect(() => {
    if (!selectedStep?.id) return;
    const element = stepRefs.current[selectedStep.id];
    const drawer = element?.closest<HTMLElement>('[data-interactive-zone="task-drawer"]');
    if (!element || !drawer) return;

    const elementRect = element.getBoundingClientRect();
    const drawerRect = drawer.getBoundingClientRect();
    const topBoundary = drawerRect.top + 72;
    const bottomBoundary = drawerRect.bottom - 20;

    if (elementRect.top < topBoundary) {
      drawer.scrollTo({ top: Math.max(0, drawer.scrollTop - (topBoundary - elementRect.top)), behavior: "smooth" });
    } else if (elementRect.bottom > bottomBoundary) {
      drawer.scrollTo({ top: drawer.scrollTop + (elementRect.bottom - bottomBoundary), behavior: "smooth" });
    }
  }, [selectedStep?.id]);

  return (
    <section className="rounded-md border border-cyan-700/20 bg-slate-950 p-3 text-cyan-50 shadow-[inset_0_0_24px_rgba(8,145,178,0.18)]">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200/80">Workbench Launcher</div>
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
                selected ? "border-cyan-300/65 bg-cyan-300/15 shadow-[0_0_18px_rgba(34,211,238,0.22)]" : "border-cyan-200/12 bg-white/[0.04] hover:border-cyan-200/35",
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
              <span className="rounded border border-cyan-300/25 bg-cyan-300/10 px-1.5 py-0.5 text-[10px] text-cyan-100">열기</span>
            </button>
          );
        })}
      </div>
    </section>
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
        <span className="rounded-md border border-emerald-700/25 bg-emerald-100 px-2 py-1 text-xs text-emerald-900">{status}</span>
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
        <span className={["rounded-md border px-2 py-1 text-xs", downloadReady ? "border-emerald-700/25 bg-emerald-100 text-emerald-900" : "border-slate-400/30 bg-slate-100 text-slate-500"].join(" ")}>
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
            className={["flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-left text-xs transition disabled:cursor-not-allowed", downloadReady && artifact.enabled ? "border-cyan-700/25 bg-white text-slate-800 hover:border-cyan-700/45 hover:bg-cyan-50" : "border-slate-300 bg-slate-100 text-slate-400"].join(" ")}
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
  return { id, title, purpose, status: "pending", detail, ...options };
}

function buildTaskCatalogItem(stage: WorkflowStage, task: WorkflowTask, legacy: LegacyTaskDetail | undefined, candidates: Candidate[]): TaskCatalogItem {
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
    return [
      createStep("ko-query", "한국어 검색식 생성", "KIPRIS 검색에 사용할 한국어 검색식을 만듭니다.", "정책 신호, 기술 키워드, 제외 키워드를 결합합니다."),
      createStep("en-query", "영어 검색식 생성", "Google Patents, USPTO, Espacenet, J-PlatPat 검색식을 만듭니다.", "영문 확장 키워드와 제외 키워드를 구성합니다."),
      createStep("ipc-cpc", "IPC/CPC 후보 생성", "분류코드 후보를 좁혀 검색 범위를 안정화합니다.", "B64F, G08G, G05D 계열을 중심으로 후보를 구성합니다."),
      createStep("kipris", "KIPRIS 자료 수집", "국내 공개특허와 등록특허를 수집합니다.", "국내 선행문헌을 수집하고 중복 후보를 정리합니다."),
      createStep("google-patents", "Google Patents 자료 수집", "글로벌 문헌 후보를 넓게 확보합니다.", "영문 검색식을 적용해 미국·유럽·일본·국제 공개문헌 후보를 수집합니다."),
      createStep("uspto", "USPTO 자료 수집", "미국 공개문헌과 대표 청구항 후보를 확인합니다.", "미국 문헌의 대표 청구항과 구성요소를 확인합니다."),
      createStep("espacenet", "Espacenet 자료 수집", "유럽 문헌과 패밀리 관계를 확인합니다.", "유럽 공개문헌과 특허 패밀리 관계를 확인합니다."),
      createStep("jplatpat", "J-PlatPat 자료 수집", "일본 공개문헌 후보를 보완합니다.", "일본 문헌 후보를 확인해 동아시아 권리화 공백을 비교합니다."),
      createStep("literature-candidates", "문헌 후보 표 구성", "수집 문헌을 대표 후보 표로 정리합니다.", "문헌번호, 출원인, 공개일, 제목, 국가, 관련도, 대표 청구항 후보를 표로 정리합니다."),
      createStep("search-intent-check", "검색 범위 의도 확인", "사용자의 권리화 의도를 확인해 검색 범위를 조정합니다.", "검색 범위를 넓힐지 등록가능성 중심으로 좁힐지 확인합니다.", {
        needsUserInput: true,
        userQuestion: "특허 검색 범위를 넓게 유지해 후보를 많이 확보할까요, 아니면 국내 적용 가능성과 등록가능성을 우선해서 좁힐까요?",
        scriptedAnswer: "한국 적용 가능성과 등록가능성을 우선해서 정밀하게 좁혀줘.",
      }),
      createStep("family-normalize", "패밀리·중복 문헌 정리", "같은 발명군과 중복 문헌을 제거합니다.", "동일 패밀리와 중복 공개문헌을 정규화합니다."),
      createStep("representative-claim", "대표 청구항 추출", "대표 청구항과 구성요소를 분리합니다.", "후속 충돌도 계산에 필요한 대표 청구항을 추출합니다."),
      createStep("evidence-ledger", "근거원장 연결", "출처와 판단근거를 원장에 연결합니다.", "자료 기준일, 검색식, 출처, 판단 이유를 저장합니다."),
    ];
  }

  if (stage.order === 2) {
    return [
      createStep("candidate-snapshot", "후보 스냅샷 생성", "후보군을 저장 가능한 객체로 고정합니다.", `${candidates.length}개 후보 속성을 정리합니다.`),
      createStep("priority-score", "우선순위 점수 계산", "정책 신호와 공백 벡터를 점수화합니다.", "정책·조달·출원밀도·청구항 충돌도를 계산합니다."),
      createStep("claim-collision", "청구항 충돌도 계산", "선행문헌과 충돌 위험을 산출합니다.", "독립항 후보의 충돌 위험을 낮춥니다."),
      createStep("ranking-gate", "후보 랭킹 확정", "사용자에게 보여줄 상위 후보를 정합니다.", "10개 단위 후보군을 구성합니다.", {
        needsUserInput: true,
        userQuestion: "후보를 넓게 10개 보여줄까요, 아니면 등록가능성 높은 상위 후보만 압축할까요?",
        scriptedAnswer: "등록가능성 높은 상위 후보 중심으로 압축해줘.",
      }),
    ];
  }

  if (stage.order === 3) {
    return [
      createStep("invention-input", "입력 아이디어 구조화", "선택 후보나 사용자 아이디어를 발명 요소로 나눕니다.", "기술문제, 해결수단, 구성요소를 분리합니다."),
      createStep("problem-solution", "기술문제·해결수단 매칭", "문제와 해결수단의 인과관계를 맞춥니다.", "명세서 논리 뼈대를 만듭니다."),
      createStep("claim-tree", "청구항 트리 생성", "독립항과 종속항 구조를 만듭니다.", "권리범위를 단계별로 구성합니다."),
      createStep("rqi", "등록가능성 품질지수 산출", "명확성·뒷받침·충돌 위험을 점검합니다.", "RQI 점수와 보완 항목을 생성합니다.", {
        needsUserInput: true,
        userQuestion: "독립항을 넓게 잡을까요, 아니면 등록가능성을 우선해 좁게 잡을까요?",
        scriptedAnswer: "등록가능성을 우선하되 후속 분할출원 여지를 남겨줘.",
      }),
      createStep("spec-draft", "명세서 초안 생성", "DOCX 명세서 초안을 만듭니다.", "기술분야, 배경기술, 해결과제, 구성, 효과, 청구항을 생성합니다."),
    ];
  }

  return [
    createStep("upload-spec", "출원자료 또는 명세서 업로드 확인", "기존 자료를 거래자료 생성 입력으로 정리합니다.", "출원 상태, 공개 가능 문장, 보호 정보 후보를 분리합니다."),
    createStep("confidentiality-split", "비기밀·보호정보 분리", "외부 제안서에 넣을 수 있는 범위를 정합니다.", "공개 가능 효과와 보호해야 할 청구항 구조를 분리합니다.", {
      needsUserInput: true,
      userQuestion: "외부 제안서에는 어느 정도까지 기술 구성을 공개할까요? 비기밀 효과 중심으로만 공개할까요, 아니면 적용시장과 핵심 구성 일부까지 포함할까요?",
      scriptedAnswer: "비기밀 효과와 적용시장 중심으로 공개하고, 핵심 구성은 보호 정보로 분리해줘.",
    }),
    createStep("one-pager", "비기밀 1페이지 제안서 생성", "기술거래용 요약 제안서를 구성합니다.", "문제, 해결, 적용시장, 협업 포인트를 1페이지로 압축합니다.", {
      needsUserInput: true,
      userQuestion: "1페이지 제안서는 기술 깊이를 강조할까요, 아니면 시장성과 협업 가능성을 더 강조할까요?",
      scriptedAnswer: "시장성과 협업 가능성을 우선 강조하고, 기술 깊이는 비기밀 범위 안에서만 정리해줘.",
    }),
    createStep("buyer-targets", "수요처 후보 정리", "기업·기관 후보를 정리합니다.", "적용시장과 기술수요를 기준으로 타깃 후보를 정리합니다."),
    createStep("package-download", "거래 패키지 산출", "DOCX·CSV·JSON 산출물을 묶습니다.", "다운로드 가능한 기술거래 패키지를 준비합니다."),
  ];
}

function buildAiCheck(stage: WorkflowStage, task: WorkflowTask) {
  return task.aiSelfCheck.items.length > 0
    ? task.aiSelfCheck.items
    : [
        `${stage.title} 목적과 현재 소작업 목적의 일치 여부 확인`,
        "사용자 입력 의도와 산출물 연결성 확인",
        "근거원장 기록 기준 확인",
        "다음 단계 전달 조건 확인",
      ];
}

function buildRuleValidation(stage: WorkflowStage, task: WorkflowTask) {
  return task.ruleValidation.items.length > 0
    ? task.ruleValidation.items
    : [
        `${stage.order}단계 규칙 준수`,
        "검색식·점수·명세서·거래자료 형식 검증",
        "DOCX 주요 산출물 준비 여부 확인",
        "사용자 승인 게이트 확인",
      ];
}

function createDownloadArtifacts(
  project: Project,
  stage: WorkflowStage,
  task: WorkflowTask,
  item: TaskCatalogItem,
  taskArtifacts: Artifact[],
  candidates: Candidate[],
): DownloadArtifact[] {
  const majorDocx = taskArtifacts.find((artifact) => artifact.format === "DOCX") ?? taskArtifacts[0];
  const baseContent = [
    `Project: ${project.title}`,
    `Stage: ${stage.order} / ${stage.title}`,
    `Task: ${task.order}. ${item.title}`,
    `Evidence Ledger: ${item.evidenceLedgerId}`,
    `Candidate Count: ${candidates.length}`,
    `Next Action: ${item.nextAction}`,
  ].join("\n");

  return [
    {
      label: majorDocx ? `${majorDocx.name} (${majorDocx.format})` : "주요 DOCX 산출물",
      filename: majorDocx?.path?.split("/").pop() ?? `${task.id}_major_output.docx`,
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      content: baseContent,
      enabled: true,
    },
    {
      label: "근거원장 JSON",
      filename: `${task.id}_evidence_ledger.json`,
      mimeType: "application/json;charset=utf-8",
      content: JSON.stringify({ projectId: project.id, stageId: stage.id, taskId: task.id, ledgerId: item.evidenceLedgerId }, null, 2),
      enabled: true,
    },
  ];
}

function downloadArtifact(artifact: DownloadArtifact) {
  const blob = new Blob([artifact.content], { type: artifact.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = artifact.filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function getQuestionKey(taskId: string, internalStepId: string) {
  return `${taskId}:${internalStepId}`;
}
