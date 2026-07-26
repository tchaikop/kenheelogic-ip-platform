import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { Header } from "./components/Header";
import {
  ChatRouter,
  buildAssistantResponse,
  type ActiveQuestionPrompt,
  type AssistantResponse,
} from "./components/ChatRouter";
import { ProjectStatusBar } from "./components/ProjectStatusBar";
import { StageBoard } from "./components/StageBoard";
import { ControlPanel } from "./components/ControlPanel";
import { AssistantDrawer, type AssistantMessage } from "./components/AssistantDrawer";
import { PublicProductShowcase } from "./components/PublicProductShowcase";
import { PatentMonetizationStory } from "./components/PatentMonetizationStory";
import "./styles/landing-system.css";
import {
  artifacts,
  candidates,
  mockProject,
  taskCatalog,
  workflowStages,
} from "./data/mockWorkflow";
import type { TaskStatus, WorkflowTask } from "./types/workflow";

type RunMode = "guide" | "live";
type DrawerType = "task" | "assistant" | null;
type ViewMode = "heroIntro" | "chatInput" | "stageFocus" | "manual";
type ScenarioLabel = "AI 추천 바람" | "개인 아이디어 있음" | "출원 명세서 업로드";

type DemoStep =
  | { type: "hero"; duration: number }
  | { type: "chat"; text: string; duration: number }
  | { type: "stage"; stageId: string; taskId: string; duration: number }
  | { type: "taskDrawer"; taskId: string; duration: number }
  | { type: "internalStep"; taskId: string; internalStepId: string; duration: number }
  | { type: "openKitchen"; taskId: string; internalStepId: string; duration: number }
  | { type: "aiQuestion"; taskId: string; internalStepId: string; question: string; duration: number }
  | { type: "chatAnswer"; text: string; duration: number }
  | { type: "drawerNext"; taskId: string; internalStepId: string; duration: number }
  | { type: "completeStage"; stageId: string; duration: number }
  | { type: "ready"; duration: number };

interface AppState {
  mode: RunMode;
  viewMode: ViewMode;
  activeStageId: string;
  activeTaskId: string;
  focusedStageId: string | null;
  activeDrawerType: DrawerType;
  activeDrawerTaskId: string | null;
  routerSelection: ScenarioLabel | null;
  taskStatusMap: Record<string, TaskStatus>;
  assistantMessages: AssistantMessage[];
  assistantRelatedStageId: string | null;
  assistantRelatedTaskId: string | null;
}

interface WorkChatMessage {
  role: "assistant" | "user";
  content: string;
  relatedTaskId?: string;
  relatedInternalStepId?: string;
}

const allTasks = workflowStages.flatMap((stage) => stage.tasks);
const stageTaskOrder: Record<string, string[]> = Object.fromEntries(
  workflowStages.map((stage) => [stage.id, stage.tasks.map((task) => task.id)]),
);

const TRUSTED_KENHEELOGIC_ORIGINS = new Set([
  "https://kenheelogic.com",
  "https://www.kenheelogic.com",
]);

function isTrustedKenheelogicOrigin(origin: string) {
  return TRUSTED_KENHEELOGIC_ORIGINS.has(origin)
    || /^https:\/\/deploy-preview-\d+--kenheelogic-homepage\.netlify\.app$/.test(origin);
}

const aiRecommendationDemoSteps: DemoStep[] = [
  { type: "hero", duration: 2100 },
  {
    type: "chat",
    text: "아이디어는 없고, 출원 가능성이 높은 특허 공백을 추천받고 싶습니다.",
    duration: 2500,
  },
  { type: "stage", stageId: "stage-1", taskId: "stage-1-task-1", duration: 1050 },
  { type: "stage", stageId: "stage-1", taskId: "stage-1-task-6", duration: 1050 },
  { type: "stage", stageId: "stage-1", taskId: "stage-1-task-9", duration: 1050 },
  { type: "taskDrawer", taskId: "stage-1-task-9", duration: 1100 },
  { type: "internalStep", taskId: "stage-1-task-9", internalStepId: "google-patents", duration: 900 },
  { type: "openKitchen", taskId: "stage-1-task-9", internalStepId: "google-patents", duration: 3600 },
  {
    type: "aiQuestion",
    taskId: "stage-1-task-9",
    internalStepId: "search-intent-check",
    question: "특허 검색 범위를 넓게 유지해 후보를 많이 확보할까요, 아니면 국내 적용 가능성과 등록가능성을 우선해서 좁힐까요?",
    duration: 2400,
  },
  {
    type: "chatAnswer",
    text: "한국 적용 가능성과 등록가능성을 우선해서 정밀하게 좁혀줘.",
    duration: 3000,
  },
  { type: "drawerNext", taskId: "stage-1-task-9", internalStepId: "family-normalize", duration: 1500 },
  { type: "drawerNext", taskId: "stage-1-task-9", internalStepId: "representative-claim", duration: 1500 },
  { type: "completeStage", stageId: "stage-1", duration: 1000 },
  { type: "stage", stageId: "stage-2", taskId: "stage-2-task-1", duration: 1200 },
  { type: "stage", stageId: "stage-2", taskId: "stage-2-task-3", duration: 1200 },
  { type: "completeStage", stageId: "stage-2", duration: 850 },
  { type: "stage", stageId: "stage-3", taskId: "stage-3-task-1", duration: 1200 },
  { type: "stage", stageId: "stage-3", taskId: "stage-3-task-3", duration: 1200 },
  { type: "completeStage", stageId: "stage-3", duration: 850 },
  { type: "stage", stageId: "stage-4", taskId: "stage-4-task-1", duration: 1200 },
  { type: "stage", stageId: "stage-4", taskId: "stage-4-task-3", duration: 1200 },
  { type: "completeStage", stageId: "stage-4", duration: 850 },
  { type: "ready", duration: 1200 },
];

function App() {
  const heroRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const chatRef = useRef<HTMLDivElement | null>(null);
  const suppressNextManualActionRef = useRef(false);
  const [canAccessPremium, setCanAccessPremium] = useState(false);
  const [demoStepIndex, setDemoStepIndex] = useState(0);
  const [appState, setAppState] = useState<AppState>(() => buildDemoState(aiRecommendationDemoSteps[0], []));
  const [activeQuestionPrompt, setActiveQuestionPrompt] = useState<ActiveQuestionPrompt | null>(null);
  const [questionAnswers, setQuestionAnswers] = useState<Record<string, string>>({});
  const [, setWorkChatMessages] = useState<WorkChatMessage[]>([]);

  const shortsCaptureMode = useMemo(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("capture") === "shorts";
  }, []);

  const embeddedDemoMode = useMemo(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("embeddedDemo") === "1";
  }, []);

  useEffect(() => {
    if (!embeddedDemoMode) return;
    const root = document.getElementById("root");
    if (!root) return;
    root.setAttribute("inert", "");
    return () => root.removeAttribute("inert");
  }, [embeddedDemoMode]);

  const currentDemoStep = aiRecommendationDemoSteps[demoStepIndex] ?? aiRecommendationDemoSteps[0];
  const walkthroughMode = appState.mode === "guide";

  useEffect(() => {
    const receiveAccess = (event: MessageEvent) => {
      if (window.parent === window || event.source !== window.parent) return;
      if (!isTrustedKenheelogicOrigin(event.origin)) return;
      if (event.data?.type !== "kenheelogic:premium-access") return;
      setCanAccessPremium(event.data.canAccessPremium === true);
    };

    window.addEventListener("message", receiveAccess);
    return () => window.removeEventListener("message", receiveAccess);
  }, []);

  useEffect(() => {
    if (!canAccessPremium) return;
    setAppState((current) => buildManualReadyState(current.assistantMessages));
    setDemoStepIndex(0);
    setActiveQuestionPrompt(null);
    setQuestionAnswers({});
  }, [canAccessPremium]);

  const activeStage = useMemo(
    () => workflowStages.find((stage) => stage.id === appState.activeStageId) ?? workflowStages[0],
    [appState.activeStageId],
  );
  const activeTask = useMemo(
    () => allTasks.find((task) => task.id === appState.activeTaskId) ?? allTasks[0],
    [appState.activeTaskId],
  );
  const drawerTask = useMemo(
    () => appState.activeDrawerTaskId ? allTasks.find((task) => task.id === appState.activeDrawerTaskId) ?? activeTask : activeTask,
    [activeTask, appState.activeDrawerTaskId],
  );
  const drawerStage = useMemo(
    () => workflowStages.find((stage) => stage.id === drawerTask.stageId) ?? activeStage,
    [activeStage, drawerTask.stageId],
  );
  const assistantStage = useMemo(
    () => appState.assistantRelatedStageId ? workflowStages.find((stage) => stage.id === appState.assistantRelatedStageId) : undefined,
    [appState.assistantRelatedStageId],
  );
  const assistantTask = useMemo(
    () => appState.assistantRelatedTaskId ? allTasks.find((task) => task.id === appState.assistantRelatedTaskId) : undefined,
    [appState.assistantRelatedTaskId],
  );
  const activeTaskIds = Object.entries(appState.taskStatusMap)
    .filter(([, status]) => status === "running")
    .map(([taskId]) => taskId);
  const workViewActive = appState.viewMode === "stageFocus" || appState.viewMode === "manual";

  const handleQuestionAnswer = useCallback((answer: string) => {
    const trimmed = answer.trim();
    if (!trimmed) return;
    setActiveQuestionPrompt((current) => {
      if (!current) return null;
      const key = getQuestionKey(current.taskId, current.internalStepId);
      setQuestionAnswers((answers) => ({ ...answers, [key]: trimmed }));
      setWorkChatMessages((messages) => [...messages, { role: "user", content: trimmed, relatedTaskId: current.taskId, relatedInternalStepId: current.internalStepId }]);
      return { ...current, status: "answered", answer: trimmed };
    });
  }, []);

  const enterManualReadyMode = useCallback(() => {
    let enteredFromGuide = false;
    setAppState((current) => {
      if (current.mode !== "guide") return current;
      enteredFromGuide = true;
      return buildManualReadyState(current.assistantMessages);
    });
    if (enteredFromGuide) {
      setDemoStepIndex(0);
      setActiveQuestionPrompt(null);
      setQuestionAnswers({});
      suppressNextManualActionRef.current = true;
      window.setTimeout(() => { suppressNextManualActionRef.current = false; }, 160);
    }
  }, []);

  const resetToInitialView = useCallback(() => {
    setAppState((current) => buildManualReadyState(current.assistantMessages));
    setDemoStepIndex(0);
    setActiveQuestionPrompt(null);
    setQuestionAnswers({});
  }, []);

  const handleBackgroundClick = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      const target = event.target as HTMLElement;
      if (target.closest(["[data-interactive-zone]", "[data-stage-card-id]", "[data-task-button-id]", "button", "a", "input", "textarea", "select", "[role='button']"].join(","))) return;
      resetToInitialView();
    },
    [resetToInitialView],
  );

  useEffect(() => {
    const stopOnUserInput = () => enterManualReadyMode();
    const listenerOptions: AddEventListenerOptions = { capture: true };
    window.addEventListener("click", stopOnUserInput, listenerOptions);
    window.addEventListener("pointerdown", stopOnUserInput, listenerOptions);
    window.addEventListener("touchstart", stopOnUserInput, listenerOptions);
    window.addEventListener("keydown", stopOnUserInput, listenerOptions);
    window.addEventListener("focusin", stopOnUserInput, listenerOptions);
    window.addEventListener("input", stopOnUserInput, listenerOptions);
    return () => {
      window.removeEventListener("click", stopOnUserInput, listenerOptions);
      window.removeEventListener("pointerdown", stopOnUserInput, listenerOptions);
      window.removeEventListener("touchstart", stopOnUserInput, listenerOptions);
      window.removeEventListener("keydown", stopOnUserInput, listenerOptions);
      window.removeEventListener("focusin", stopOnUserInput, listenerOptions);
      window.removeEventListener("input", stopOnUserInput, listenerOptions);
    };
  }, [enterManualReadyMode]);

  useEffect(() => {
    // Keep the outer landing page static; only the isolated embedded demo may advance.
    if (!embeddedDemoMode || appState.mode !== "guide") return;
    const step = aiRecommendationDemoSteps[demoStepIndex] ?? aiRecommendationDemoSteps[0];
    if (window.parent !== window) {
      window.parent.postMessage({ type: "kenheelogic:demo-will-update", stepIndex: demoStepIndex }, window.location.origin);
    }
    setAppState((current) => current.mode === "guide" ? buildDemoState(step, current.assistantMessages) : current);

    if (step.type === "aiQuestion") {
      const task = allTasks.find((item) => item.id === step.taskId) ?? allTasks[0];
      setActiveQuestionPrompt({
        taskId: task.id,
        internalStepId: step.internalStepId,
        taskTitle: task.name,
        internalStepTitle: "검색 범위 의도 확인",
        question: step.question,
        status: "waiting",
        scriptedAnswer: aiRecommendationDemoSteps.find((item): item is Extract<DemoStep, { type: "chatAnswer" }> => item.type === "chatAnswer")?.text,
      });
      return;
    }

    if (step.type === "drawerNext" || step.type === "completeStage" || step.type === "ready") {
      setActiveQuestionPrompt(null);
      if (step.type !== "drawerNext") setQuestionAnswers({});
      return;
    }
  }, [embeddedDemoMode, appState.mode, demoStepIndex]);

  useEffect(() => {
    // Keep the outer landing page static; only the isolated embedded demo may advance.
    if (!embeddedDemoMode || appState.mode !== "guide") return;
    const step = aiRecommendationDemoSteps[demoStepIndex] ?? aiRecommendationDemoSteps[0];
    const timer = window.setTimeout(() => {
      setDemoStepIndex((current) => current >= aiRecommendationDemoSteps.length - 1 ? current : current + 1);
    }, step.duration);
    return () => window.clearTimeout(timer);
  }, [embeddedDemoMode, appState.mode, demoStepIndex]);

  useEffect(() => {
    if (!embeddedDemoMode || appState.mode !== "guide") return;
    if (activeQuestionPrompt?.status !== "waiting") return;
    if (currentDemoStep.type !== "chatAnswer") return;
    const scriptedAnswer = activeQuestionPrompt.scriptedAnswer ?? "한국 적용 가능성과 등록가능성을 우선해서 정밀하게 좁혀줘.";
    const timer = window.setTimeout(() => handleQuestionAnswer(scriptedAnswer), 1100);
    return () => window.clearTimeout(timer);
  }, [activeQuestionPrompt, embeddedDemoMode, appState.mode, currentDemoStep.type, handleQuestionAnswer]);

  const moveToLive = (patch: Partial<AppState> = {}) => {
    setAppState((current) => ({
      ...current,
      mode: "live",
      viewMode: "manual",
      focusedStageId: patch.activeStageId ?? current.activeStageId,
      activeDrawerType: null,
      activeDrawerTaskId: null,
      ...patch,
    }));
  };

  const clearWorkQuestion = () => setActiveQuestionPrompt(null);

  const appendAssistantResponse = (response: AssistantResponse) => {
    clearWorkQuestion();
    const relatedTask = response.relatedTaskId ? allTasks.find((task) => task.id === response.relatedTaskId) : undefined;
    const relatedStageId = response.relatedStageId ?? relatedTask?.stageId ?? null;
    setAppState((current) => ({
      ...current,
      mode: "live",
      activeDrawerType: "assistant",
      activeDrawerTaskId: null,
      viewMode: "manual",
      focusedStageId: relatedStageId ?? current.focusedStageId,
      assistantMessages: [
        ...current.assistantMessages,
        { role: "user", content: response.question, relatedStageId: relatedStageId ?? undefined, relatedTaskId: response.relatedTaskId },
        { role: "assistant", content: response.answer, relatedStageId: relatedStageId ?? undefined, relatedTaskId: response.relatedTaskId },
      ],
      assistantRelatedStageId: relatedStageId,
      assistantRelatedTaskId: response.relatedTaskId ?? null,
      activeStageId: relatedStageId ?? current.activeStageId,
      activeTaskId: relatedTask?.id ?? current.activeTaskId,
      taskStatusMap: relatedTask ? buildTaskStatusMap(relatedTask.stageId, relatedTask.id) : current.taskStatusMap,
    }));
  };

  const handleRouterSelection = (selection: string) => {
    if (suppressNextManualActionRef.current) return;
    clearWorkQuestion();
    setQuestionAnswers({});
    const target = getLiveEntry(selection);
    moveToLive({
      routerSelection: target.selection,
      activeStageId: target.stageId,
      activeTaskId: target.taskId,
      taskStatusMap: buildTaskStatusMap(target.stageId, target.taskId),
    });
  };

  const startLiveEntryFromQuestion = (question: string) => {
    const target = getLiveEntryFromQuestion(question);
    if (!target) return false;
    clearWorkQuestion();
    setQuestionAnswers({});
    moveToLive({
      routerSelection: target.selection,
      activeStageId: target.stageId,
      activeTaskId: target.taskId,
      taskStatusMap: buildTaskStatusMap(target.stageId, target.taskId),
    });
    return true;
  };

  const handleChatRouterResponse = (response: AssistantResponse) => {
    if (appState.mode === "live" && appState.viewMode === "chatInput" && !activeQuestionPrompt && startLiveEntryFromQuestion(response.question)) return;
    appendAssistantResponse(response);
  };

  const handleAssistantAsk = (question: string) => {
    if (appState.mode === "live" && appState.viewMode === "chatInput" && !activeQuestionPrompt) {
      const target = getLiveEntryFromQuestion(question);
      if (target) {
        moveToLive({
          routerSelection: target.selection,
          activeStageId: target.stageId,
          activeTaskId: target.taskId,
          taskStatusMap: buildTaskStatusMap(target.stageId, target.taskId),
        });
        return;
      }
    }
    const docxArtifacts = artifacts.filter((artifact) => artifact.format === "DOCX");
    appendAssistantResponse(buildAssistantResponse(question, mockProject, candidates, docxArtifacts));
  };

  const handleQuestionPrompt = (prompt: Omit<ActiveQuestionPrompt, "status">) => {
    setActiveQuestionPrompt((current) => {
      if (current?.status === "waiting" && current.taskId === prompt.taskId && current.internalStepId === prompt.internalStepId) return current;
      return { ...prompt, status: "waiting" };
    });
    setWorkChatMessages((messages) => [...messages, { role: "assistant", content: prompt.question, relatedTaskId: prompt.taskId, relatedInternalStepId: prompt.internalStepId }]);
  };

  const handleSelectStage = (stageId: string) => {
    if (suppressNextManualActionRef.current) return;
    clearWorkQuestion();
    setQuestionAnswers({});
    const stage = workflowStages.find((item) => item.id === stageId) ?? workflowStages[0];
    const firstTask = stage.tasks[0];
    moveToLive({ activeStageId: stage.id, activeTaskId: firstTask.id, taskStatusMap: buildTaskStatusMap(stage.id, firstTask.id) });
  };

  const handleSelectTask = (taskId: string) => {
    if (suppressNextManualActionRef.current) return;
    clearWorkQuestion();
    setQuestionAnswers({});
    const task = allTasks.find((item) => item.id === taskId);
    if (!task) return;
    moveToLive({ activeStageId: task.stageId, activeTaskId: task.id, activeDrawerType: "task", activeDrawerTaskId: task.id, taskStatusMap: buildTaskStatusMap(task.stageId, task.id) });
  };

  const walkthroughInputText =
    appState.mode === "guide" && currentDemoStep.type === "chat"
      ? currentDemoStep.text
      : appState.mode === "guide" && currentDemoStep.type === "chatAnswer"
        ? currentDemoStep.text
        : activeQuestionPrompt?.status === "waiting"
          ? activeQuestionPrompt.scriptedAnswer ?? "한국 적용 가능성과 등록가능성을 우선해서 정밀하게 좁혀줘."
          : "아이디어는 없고, 출원 가능성이 높은 특허 공백을 추천받고 싶습니다.";

  const forcedInternalStepId =
    appState.mode === "guide" &&
    (currentDemoStep.type === "internalStep" || currentDemoStep.type === "openKitchen" || currentDemoStep.type === "aiQuestion" || currentDemoStep.type === "chatAnswer" || currentDemoStep.type === "drawerNext")
      ? currentDemoStep.type === "chatAnswer"
        ? activeQuestionPrompt?.internalStepId ?? "search-intent-check"
        : currentDemoStep.internalStepId
      : null;

  const forcedOpenKitchenStepId =
    appState.mode === "guide" &&
    (currentDemoStep.type === "openKitchen" || currentDemoStep.type === "aiQuestion" || currentDemoStep.type === "chatAnswer")
      ? forcedInternalStepId
      : null;

  const autoOpenKitchenEnabled =
    appState.mode === "guide" &&
    (currentDemoStep.type === "openKitchen" || currentDemoStep.type === "aiQuestion" || currentDemoStep.type === "chatAnswer");

  const returnToKenheelogic = () => {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    window.location.assign("https://kenheelogic.com");
  };

  if (embeddedDemoMode) {
    return (
      <main className="product-demo-embedded-root" aria-label="자동 실행 중인 IP 플랫폼">
        <div className="product-demo-frame__locked" aria-hidden="true">
          <ProjectStatusBar project={mockProject} selectedStage={activeStage} selectedTask={activeTask} idle={!workViewActive} />
          <div className="relative" data-demo-stage-shell data-guide-running={walkthroughMode ? "true" : "false"}>
            <StageBoard
              ref={stageRef}
              stages={workflowStages}
              selectedStageId={appState.focusedStageId}
              selectedTaskId={workViewActive ? appState.activeTaskId : ""}
              activeTaskIds={workViewActive ? activeTaskIds : []}
              taskStatusMap={appState.taskStatusMap}
              captureMode={shortsCaptureMode}
              onSelectStage={handleSelectStage}
              onSelectTask={handleSelectTask}
            />
          </div>
          <div ref={chatRef} className="mx-auto mt-3 w-full max-w-5xl">
            <ChatRouter
              mode={appState.viewMode === "heroIntro" ? "" : appState.routerSelection ?? ""}
              onModeChange={handleRouterSelection}
              onActivate={() => undefined}
              onAssistantQuestion={handleChatRouterResponse}
              activeQuestionPrompt={activeQuestionPrompt}
              onQuestionAnswer={handleQuestionAnswer}
              project={mockProject}
              candidates={candidates}
              artifacts={artifacts}
              captureMode={shortsCaptureMode}
              walkthroughMode={walkthroughMode}
              walkthroughInputText={walkthroughInputText}
            />
          </div>
        </div>
        <div className="product-demo-overlays" aria-hidden="true">
          <ControlPanel
            stage={drawerStage}
            task={drawerTask}
            taskDetail={taskCatalog[drawerTask.id]}
            project={mockProject}
            artifacts={artifacts}
            candidates={candidates}
            drawerOpen={appState.activeDrawerType === "task"}
            autoCycle={appState.mode === "guide"}
            captureMode={shortsCaptureMode}
            activeQuestionPrompt={activeQuestionPrompt}
            questionAnswers={questionAnswers}
            autoOpenKitchenEnabled={autoOpenKitchenEnabled}
            forcedInternalStepId={forcedInternalStepId}
            forcedOpenKitchenStepId={forcedOpenKitchenStepId}
            onQuestionPrompt={handleQuestionPrompt}
            onClose={() => { clearWorkQuestion(); moveToLive({ activeDrawerType: null, activeDrawerTaskId: null }); }}
          />
          <AssistantDrawer
            messages={appState.assistantMessages}
            relatedStage={assistantStage}
            relatedTask={assistantTask}
            drawerOpen={appState.activeDrawerType === "assistant"}
            onClose={() => moveToLive({ activeDrawerType: null })}
            onAsk={handleAssistantAsk}
            onFocusStage={handleSelectStage}
            onFocusTask={handleSelectTask}
          />
        </div>
      </main>
    );
  }

  return (
    <main onClick={handleBackgroundClick} className={["mx-auto flex min-h-screen w-full max-w-[1720px] flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8", shortsCaptureMode ? "max-[640px]:gap-2 max-[640px]:px-3 max-[640px]:py-2" : ""].join(" ")}>
      <div className="flex justify-start" data-interactive-zone="back-navigation">
        <button type="button" onClick={returnToKenheelogic} className="group inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700 shadow-[0_10px_28px_rgba(15,118,110,0.10)] transition hover:-translate-y-0.5 hover:border-teal-400 hover:text-teal-800">
          <span aria-hidden="true" className="text-base transition group-hover:-translate-x-0.5">←</span>
          이전으로 돌아가기
        </button>
      </div>
      <div ref={heroRef}><Header captureMode={shortsCaptureMode} /></div>
      <PublicProductShowcase
        unrestricted={canAccessPremium}
        statusBar={
          <ProjectStatusBar project={mockProject} selectedStage={activeStage} selectedTask={activeTask} idle={!workViewActive} />
        }
        demo={
          <div className="relative" data-demo-stage-shell data-guide-running={walkthroughMode ? "true" : "false"}>
            <StageBoard
              ref={stageRef}
              stages={workflowStages}
              selectedStageId={appState.focusedStageId}
              selectedTaskId={workViewActive ? appState.activeTaskId : ""}
              activeTaskIds={workViewActive ? activeTaskIds : []}
              taskStatusMap={appState.taskStatusMap}
              captureMode={shortsCaptureMode}
              onSelectStage={handleSelectStage}
              onSelectTask={handleSelectTask}
            />
          </div>
        }
        console={
          <div ref={chatRef} className="mx-auto mt-3 w-full max-w-5xl">
            <ChatRouter
              mode={appState.viewMode === "heroIntro" ? "" : appState.routerSelection ?? ""}
              onModeChange={handleRouterSelection}
              onActivate={() => undefined}
              onAssistantQuestion={handleChatRouterResponse}
              activeQuestionPrompt={activeQuestionPrompt}
              onQuestionAnswer={handleQuestionAnswer}
              project={mockProject}
              candidates={candidates}
              artifacts={artifacts}
              captureMode={shortsCaptureMode}
              walkthroughMode={walkthroughMode}
              walkthroughInputText={walkthroughInputText}
            />
          </div>
        }
        overlays={
          <>
          <ControlPanel
          stage={drawerStage}
          task={drawerTask}
          taskDetail={taskCatalog[drawerTask.id]}
          project={mockProject}
          artifacts={artifacts}
          candidates={candidates}
          drawerOpen={appState.activeDrawerType === "task"}
          autoCycle={appState.mode === "guide"}
          captureMode={shortsCaptureMode}
          activeQuestionPrompt={activeQuestionPrompt}
          questionAnswers={questionAnswers}
          autoOpenKitchenEnabled={autoOpenKitchenEnabled}
          forcedInternalStepId={forcedInternalStepId}
          forcedOpenKitchenStepId={forcedOpenKitchenStepId}
          onQuestionPrompt={handleQuestionPrompt}
          onClose={() => { clearWorkQuestion(); moveToLive({ activeDrawerType: null, activeDrawerTaskId: null }); }}
          />
          
          <AssistantDrawer
          messages={appState.assistantMessages}
          relatedStage={assistantStage}
          relatedTask={assistantTask}
          drawerOpen={appState.activeDrawerType === "assistant"}
          onClose={() => moveToLive({ activeDrawerType: null })}
          onAsk={handleAssistantAsk}
          onFocusStage={handleSelectStage}
          onFocusTask={handleSelectTask}
          />
          </>
        }
      />

      <PatentMonetizationStory />

      <div className="flex justify-center py-2" data-interactive-zone="back-navigation">
        <button type="button" onClick={returnToKenheelogic} className="group inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/90 px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-[0_10px_28px_rgba(15,118,110,0.10)] transition hover:-translate-y-0.5 hover:border-teal-400 hover:text-teal-800">
          <span aria-hidden="true" className="text-base transition group-hover:-translate-x-0.5">←</span>
          이전으로 돌아가기
        </button>
      </div>


    </main>
  );
}

function buildManualReadyState(assistantMessages: AssistantMessage[] = []): AppState {
  return {
    mode: "live",
    viewMode: "chatInput",
    activeStageId: "",
    activeTaskId: "",
    focusedStageId: null,
    activeDrawerType: null,
    activeDrawerTaskId: null,
    routerSelection: null,
    taskStatusMap: {},
    assistantMessages,
    assistantRelatedStageId: null,
    assistantRelatedTaskId: null,
  };
}

function buildDemoState(step: DemoStep, assistantMessages: AssistantMessage[] = []): AppState {
  const base: AppState = {
    mode: step.type === "ready" ? "live" : "guide",
    viewMode: step.type === "ready" ? "chatInput" : "heroIntro",
    activeStageId: "",
    activeTaskId: "",
    focusedStageId: null,
    activeDrawerType: null,
    activeDrawerTaskId: null,
    routerSelection: null,
    taskStatusMap: {},
    assistantMessages,
    assistantRelatedStageId: null,
    assistantRelatedTaskId: null,
  };

  if (step.type === "hero" || step.type === "ready") return base;
  if (step.type === "chat") return { ...base, viewMode: "chatInput", routerSelection: "AI 추천 바람" };
  if (step.type === "completeStage") {
    const stage = workflowStages.find((item) => item.id === step.stageId) ?? workflowStages[0];
    const lastTask = stage.tasks[stage.tasks.length - 1] ?? stage.tasks[0];
    return {
      ...base,
      viewMode: "stageFocus",
      activeStageId: stage.id,
      activeTaskId: lastTask.id,
      focusedStageId: stage.id,
      routerSelection: "AI 추천 바람",
      taskStatusMap: buildCompletedTaskStatusMap(stage.id),
    };
  }

  const taskId = "taskId" in step ? step.taskId : "stage-1-task-1";
  const task = allTasks.find((item) => item.id === taskId) ?? allTasks[0];
  const drawerOpen = step.type === "taskDrawer" || step.type === "internalStep" || step.type === "openKitchen" || step.type === "aiQuestion" || step.type === "chatAnswer" || step.type === "drawerNext";
  return {
    ...base,
    viewMode: "stageFocus",
    activeStageId: task.stageId,
    activeTaskId: task.id,
    focusedStageId: task.stageId,
    activeDrawerType: drawerOpen ? "task" : null,
    activeDrawerTaskId: drawerOpen ? task.id : null,
    routerSelection: "AI 추천 바람",
    taskStatusMap: buildTaskStatusMap(task.stageId, task.id),
  };
}

function buildTaskStatusMap(stageId: string, activeTaskId: string): Record<string, TaskStatus> {
  const statusMap: Record<string, TaskStatus> = {};
  const stageTasks = allTasks.filter((task) => task.stageId === stageId);
  const orderedTaskIds = stageTaskOrder[stageId] ?? stageTasks.map((task) => task.id);
  const activeTaskIndex = Math.max(0, orderedTaskIds.indexOf(activeTaskId));
  stageTasks.forEach((task) => {
    const taskIndex = orderedTaskIds.indexOf(task.id);
    statusMap[task.id] = taskIndex < activeTaskIndex ? "completed" : taskIndex === activeTaskIndex ? "running" : "pending";
  });
  return statusMap;
}

function buildCompletedTaskStatusMap(stageId: string): Record<string, TaskStatus> {
  const statusMap: Record<string, TaskStatus> = {};
  allTasks.filter((task) => task.stageId === stageId).forEach((task) => { statusMap[task.id] = "completed"; });
  return statusMap;
}

function getLiveEntry(selection: string): { selection: ScenarioLabel; stageId: string; taskId: string; order: number } {
  if (selection === "개인 아이디어 있음") return { selection, stageId: "stage-3", taskId: "stage-3-task-2", order: 2 };
  if (selection === "출원 명세서 업로드") return { selection, stageId: "stage-4", taskId: "stage-4-task-1", order: 1 };
  return { selection: "AI 추천 바람", stageId: "stage-1", taskId: "stage-1-task-1", order: 1 };
}

function getLiveEntryFromQuestion(question: string): ReturnType<typeof getLiveEntry> | null {
  const normalized = question.toLowerCase();
  if (includesAny(normalized, ["명세서 업로드", "출원 명세서", "기존 명세서", "초안 업로드", "업로드"])) return getLiveEntry("출원 명세서 업로드");
  if (includesAny(normalized, ["개인 아이디어", "내 아이디어", "아이디어 있음", "청구항 만들어", "명세서 만들어", "청구항"])) return getLiveEntry("개인 아이디어 있음");
  if (includesAny(normalized, ["추천", "아이디어 없음", "아이디어는 없", "공백 후보", "분야 추천", "특허 공백"])) return getLiveEntry("AI 추천 바람");
  return null;
}

function getQuestionKey(taskId: string, internalStepId: string) {
  return `${taskId}:${internalStepId}`;
}

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}

export default App;
