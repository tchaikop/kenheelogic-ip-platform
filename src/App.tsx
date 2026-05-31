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
import { AioDiscoverySummary } from "./components/AioDiscoverySummary";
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
type ScenarioId = "ai-recommend";
type ViewMode = "heroIntro" | "chatInput" | "stageFocus" | "manual";

interface GuidePhase {
  stageId: string;
  taskIds: string[];
}

interface GuideScenario {
  id: ScenarioId;
  label: "AI 추천 바람" | "개인 아이디어 있음" | "출원 명세서 업로드";
  phases: GuidePhase[];
}

interface GuideStep {
  scenarioIndex: number;
  phaseIndex: number;
  taskCursor: number;
}

type DemoStep =
  | { type: "hero"; duration: number }
  | { type: "chat"; text: string; duration: number }
  | { type: "stage"; stageId: string; taskId: string; duration: number }
  | { type: "taskDrawer"; taskId: string; duration: number }
  | { type: "internalStep"; taskId: string; internalStepId: string; duration: number }
  | {
      type: "openKitchen";
      taskId: string;
      internalStepId: string;
      scene: "search" | "calculate" | "draft";
      duration: number;
    }
  | {
      type: "aiQuestion";
      taskId: string;
      internalStepId: string;
      question: string;
      duration: number;
    }
  | { type: "chatAnswer"; text: string; duration: number }
  | { type: "completeStage"; stageId: string; duration: number }
  | { type: "ready"; duration: number };

interface AppState {
  mode: RunMode;
  activeScenarioId: ScenarioId;
  activeStageId: string;
  activeTaskId: string;
  viewMode: ViewMode;
  focusedStageId: string | null;
  activeDrawerType: DrawerType;
  activeDrawerTaskId: string | null;
  assistantMessages: AssistantMessage[];
  assistantRelatedStageId: string | null;
  assistantRelatedTaskId: string | null;
  routerSelection: GuideScenario["label"] | null;
  taskStatusMap: Record<string, TaskStatus>;
  guideStep: GuideStep;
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

const guideScenarios: GuideScenario[] = [
  {
    id: "ai-recommend",
    label: "AI 추천 바람",
    phases: [
      { stageId: "stage-1", taskIds: stageTaskOrder["stage-1"].slice(0, 9) },
      { stageId: "stage-2", taskIds: stageTaskOrder["stage-2"].slice(0, 3) },
      { stageId: "stage-3", taskIds: stageTaskOrder["stage-3"].slice(0, 3) },
      { stageId: "stage-4", taskIds: stageTaskOrder["stage-4"].slice(0, 3) },
    ],
  },
];

const initialGuideStep: GuideStep = { scenarioIndex: 0, phaseIndex: 0, taskCursor: 0 };
const legacyGuideTimersEnabled = false;

const aiRecommendationDemoSteps: DemoStep[] = [
  { type: "hero", duration: 2200 },
  {
    type: "chat",
    text: "아이디어는 없고, 출원 가능성이 높은 특허 공백을 추천받고 싶습니다.",
    duration: 2600,
  },
  { type: "stage", stageId: "stage-1", taskId: "stage-1-task-1", duration: 1200 },
  { type: "stage", stageId: "stage-1", taskId: "stage-1-task-6", duration: 1200 },
  { type: "stage", stageId: "stage-1", taskId: "stage-1-task-9", duration: 1200 },
  { type: "taskDrawer", taskId: "stage-1-task-9", duration: 1200 },
  {
    type: "internalStep",
    taskId: "stage-1-task-9",
    internalStepId: "google-patents",
    duration: 1000,
  },
  {
    type: "openKitchen",
    taskId: "stage-1-task-9",
    internalStepId: "google-patents",
    scene: "search",
    duration: 4200,
  },
  {
    type: "aiQuestion",
    taskId: "stage-1-task-9",
    internalStepId: "search-intent-check",
    question:
      "특허 검색 범위를 넓게 유지해 후보를 많이 확보할까요, 아니면 국내 적용 가능성과 등록가능성을 우선해서 좁힐까요?",
    duration: 2400,
  },
  {
    type: "chatAnswer",
    text: "한국 적용 가능성과 등록가능성을 우선해서 정밀하게 좁혀줘.",
    duration: 2600,
  },
  { type: "completeStage", stageId: "stage-1", duration: 1200 },
  { type: "stage", stageId: "stage-2", taskId: "stage-2-task-1", duration: 1400 },
  { type: "stage", stageId: "stage-2", taskId: "stage-2-task-3", duration: 1400 },
  { type: "completeStage", stageId: "stage-2", duration: 900 },
  { type: "stage", stageId: "stage-3", taskId: "stage-3-task-1", duration: 1400 },
  { type: "stage", stageId: "stage-3", taskId: "stage-3-task-3", duration: 1400 },
  { type: "completeStage", stageId: "stage-3", duration: 900 },
  { type: "stage", stageId: "stage-4", taskId: "stage-4-task-1", duration: 1400 },
  { type: "stage", stageId: "stage-4", taskId: "stage-4-task-3", duration: 1400 },
  { type: "completeStage", stageId: "stage-4", duration: 900 },
  { type: "ready", duration: 1200 },
];

function App() {
  const heroRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const chatRef = useRef<HTMLDivElement | null>(null);
  const suppressNextManualActionRef = useRef(false);
  const [appState, setAppState] = useState<AppState>(() =>
    buildDemoState(aiRecommendationDemoSteps[0], []),
  );
  const [demoStepIndex, setDemoStepIndex] = useState(0);
  const [activeQuestionPrompt, setActiveQuestionPrompt] =
    useState<ActiveQuestionPrompt | null>(null);
  const [questionAnswers, setQuestionAnswers] = useState<Record<string, string>>({});
  const [, setWorkChatMessages] = useState<WorkChatMessage[]>([]);
  const shortsCaptureMode = useMemo(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("capture") === "shorts";
  }, []);
  const walkthroughMode = appState.mode === "guide";
  const currentDemoStep = aiRecommendationDemoSteps[demoStepIndex] ?? aiRecommendationDemoSteps[0];

  const enterManualReadyMode = useCallback(() => {
    let enteredFromGuide = false;
    setAppState((current) =>
      current.mode === "guide"
        ? (() => {
            enteredFromGuide = true;
            return {
              ...current,
              mode: "live",
              viewMode: "chatInput",
              activeStageId: "",
              activeTaskId: "",
              focusedStageId: null,
              activeDrawerType: null,
              activeDrawerTaskId: null,
              routerSelection: null,
              taskStatusMap: {},
            };
          })()
        : current,
    );
    if (enteredFromGuide) {
      setDemoStepIndex(0);
      setActiveQuestionPrompt(null);
      setQuestionAnswers({});
      suppressNextManualActionRef.current = true;
      window.setTimeout(() => {
        chatRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 80);
      window.setTimeout(() => {
        suppressNextManualActionRef.current = false;
      }, 140);
    }
  }, []);

  const resetToInitialView = useCallback(() => {
    setAppState((current) => ({
      ...current,
      mode: "live",
      viewMode: "chatInput",
      activeStageId: "",
      activeTaskId: "",
      focusedStageId: null,
      activeDrawerType: null,
      activeDrawerTaskId: null,
      routerSelection: null,
      taskStatusMap: {},
      assistantRelatedStageId: null,
      assistantRelatedTaskId: null,
    }));
    setDemoStepIndex(0);
    setActiveQuestionPrompt(null);
    setQuestionAnswers({});
    window.setTimeout(() => {
      chatRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }, []);

  const restartGuide = useCallback(() => {
    suppressNextManualActionRef.current = true;
    setDemoStepIndex(0);
    setActiveQuestionPrompt(null);
    setQuestionAnswers({});
    setAppState(buildDemoState(aiRecommendationDemoSteps[0], []));
    window.setTimeout(() => {
      heroRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
    window.setTimeout(() => {
      suppressNextManualActionRef.current = false;
    }, 180);
  }, []);

  const handleBackgroundClick = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      const target = event.target as HTMLElement;
      if (
        target.closest(
          [
            "[data-interactive-zone]",
            "[data-stage-card-id]",
            "[data-task-button-id]",
            "button",
            "a",
            "input",
            "textarea",
            "select",
            "[role='button']",
          ].join(","),
        )
      ) {
        return;
      }

      resetToInitialView();
    },
    [resetToInitialView],
  );

  useEffect(() => {
    const stopOnUserInput = () => {
      enterManualReadyMode();
    };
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
    if (appState.mode !== "guide") return;

    const step = aiRecommendationDemoSteps[demoStepIndex] ?? aiRecommendationDemoSteps[0];
    setAppState((current) =>
      current.mode === "guide" ? buildDemoState(step, current.assistantMessages) : current,
    );

    if (step.type === "aiQuestion") {
      const task = allTasks.find((item) => item.id === step.taskId) ?? allTasks[0];
      setActiveQuestionPrompt({
        taskId: task.id,
        internalStepId: step.internalStepId,
        taskTitle: task.name,
        internalStepTitle: "검색 범위 의도 확인",
        question: step.question,
        status: "waiting",
        scriptedAnswer: aiRecommendationDemoSteps.find(
          (item): item is Extract<DemoStep, { type: "chatAnswer" }> =>
            item.type === "chatAnswer",
        )?.text,
      });
      return;
    }

    if (step.type === "ready") {
      setActiveQuestionPrompt(null);
      setQuestionAnswers({});
      return;
    }

    if (step.type !== "chatAnswer") {
      setActiveQuestionPrompt(null);
    }
  }, [appState.mode, demoStepIndex]);

  useEffect(() => {
    if (appState.mode !== "guide") return;
    const step = aiRecommendationDemoSteps[demoStepIndex] ?? aiRecommendationDemoSteps[0];
    const timer = window.setTimeout(() => {
      setDemoStepIndex((current) =>
        current >= aiRecommendationDemoSteps.length - 1 ? current : current + 1,
      );
    }, step.duration);

    return () => window.clearTimeout(timer);
  }, [appState.mode, demoStepIndex]);

  useEffect(() => {
    if (appState.mode !== "guide") return;
    if (!legacyGuideTimersEnabled) return;

    if (appState.viewMode === "heroIntro") {
      const timer = window.setTimeout(() => {
        setAppState((current) =>
          current.mode === "guide" && current.viewMode === "heroIntro"
            ? {
                ...current,
                viewMode: "chatInput",
                focusedStageId: null,
              }
            : current,
        );
      }, 2700);

      return () => window.clearTimeout(timer);
    }

    if (appState.viewMode === "chatInput") {
      const timer = window.setTimeout(() => {
        setAppState((current) =>
          current.mode === "guide" && current.viewMode === "chatInput"
            ? buildGuideState(current.guideStep, current.assistantMessages, "stageFocus")
            : current,
        );
      }, 3600);

      return () => window.clearTimeout(timer);
    }
  }, [appState.mode, appState.viewMode]);

  useEffect(() => {
    if (appState.mode !== "guide") return;
    if (!legacyGuideTimersEnabled) return;
    if (appState.viewMode !== "stageFocus") return;
    if (appState.activeDrawerType !== null) return;

    const isCollectionTask = appState.activeTaskId === "stage-1-task-9";
    const delay = isCollectionTask
      ? 1600
      : appState.guideStep.taskCursor === 0
        ? 5200
        : 1700;

    const timer = window.setTimeout(() => {
      setAppState((current) =>
        current.mode === "guide"
          ? buildGuideState(getNextGuideStep(current.guideStep, shortsCaptureMode), current.assistantMessages)
          : current,
      );
    }, delay);

    return () => window.clearTimeout(timer);
  }, [appState.activeDrawerType, appState.activeTaskId, appState.guideStep.taskCursor, appState.mode, appState.viewMode, shortsCaptureMode]);

  useEffect(() => {
    if (appState.mode !== "guide") return;
    if (!legacyGuideTimersEnabled) return;
    if (appState.viewMode !== "stageFocus") return;

    const taskId = appState.activeTaskId;
    if (taskId !== "stage-1-task-9") return;

    const firstWalkthroughScene =
      appState.guideStep.scenarioIndex === 0 &&
      appState.guideStep.phaseIndex === 0 &&
      appState.guideStep.taskCursor === 0;
    const openTimer = window.setTimeout(
      () => {
        setAppState((current) =>
          current.mode === "guide" && current.activeTaskId === taskId
            ? {
                ...current,
                activeDrawerType: "task",
                activeDrawerTaskId: taskId,
              }
            : current,
        );
      },
      firstWalkthroughScene ? 4600 : walkthroughMode ? 900 : 0,
    );

    const closeTimer = window.setTimeout(() => {
      setAppState((current) =>
        current.mode === "guide" && current.activeTaskId === taskId
          ? {
              ...current,
              activeDrawerType: null,
              activeDrawerTaskId: null,
            }
          : current,
      );
    }, firstWalkthroughScene ? 6900 : walkthroughMode ? 21800 : 3200);

    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(closeTimer);
    };
  }, [
    appState.guideStep.phaseIndex,
    appState.guideStep.scenarioIndex,
    appState.guideStep.taskCursor,
    appState.mode,
    appState.viewMode,
    appState.activeTaskId,
    shortsCaptureMode,
  ]);

  useEffect(() => {
    if (appState.mode !== "guide") return;

    const target =
      appState.viewMode === "heroIntro"
        ? heroRef.current
        : appState.viewMode === "chatInput"
        ? chatRef.current
        : stageRef.current;

    const focusDelay =
      appState.viewMode === "heroIntro" ? 80 : appState.viewMode === "chatInput" ? 180 : 120;

    const timer = window.setTimeout(() => {
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, focusDelay);

    return () => window.clearTimeout(timer);
  }, [
    appState.activeDrawerType,
    appState.activeStageId,
    appState.activeTaskId,
    appState.viewMode,
    appState.guideStep.phaseIndex,
    appState.guideStep.taskCursor,
    appState.mode,
    shortsCaptureMode,
  ]);

  useEffect(() => {
    if (appState.mode !== "guide") return;
    if (appState.viewMode !== "stageFocus") return;

    const scrollToActiveTask = () => {
      document
        .querySelector(`[data-task-button-id="${appState.activeTaskId}"]`)
        ?.scrollIntoView({
          behavior: "smooth",
          block: "center",
          inline: "nearest",
        });
    };
    const timers = [
      window.setTimeout(scrollToActiveTask, 360),
      window.setTimeout(scrollToActiveTask, 1200),
      window.setTimeout(scrollToActiveTask, 2200),
    ];

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [appState.activeDrawerType, appState.activeTaskId, appState.mode, appState.viewMode]);

  const activeStage = useMemo(
    () =>
      workflowStages.find((stage) => stage.id === appState.activeStageId) ??
      workflowStages[0],
    [appState.activeStageId],
  );

  const activeTask = useMemo(
    () => allTasks.find((task) => task.id === appState.activeTaskId) ?? allTasks[0],
    [appState.activeTaskId],
  );

  const drawerTask = useMemo(
    () =>
      appState.activeDrawerTaskId
        ? allTasks.find((task) => task.id === appState.activeDrawerTaskId) ?? activeTask
        : activeTask,
    [activeTask, appState.activeDrawerTaskId],
  );

  const drawerStage = useMemo(
    () =>
      workflowStages.find((stage) => stage.id === drawerTask.stageId) ??
      activeStage,
    [activeStage, drawerTask.stageId],
  );

  const assistantStage = useMemo(
    () =>
      appState.assistantRelatedStageId
        ? workflowStages.find((stage) => stage.id === appState.assistantRelatedStageId)
        : undefined,
    [appState.assistantRelatedStageId],
  );

  const assistantTask = useMemo(
    () =>
      appState.assistantRelatedTaskId
        ? allTasks.find((task) => task.id === appState.assistantRelatedTaskId)
        : undefined,
    [appState.assistantRelatedTaskId],
  );

  const activeTaskIds = Object.entries(appState.taskStatusMap)
    .filter(([, status]) => status === "running")
    .map(([taskId]) => taskId);
  const workViewActive = appState.viewMode === "stageFocus" || appState.viewMode === "manual";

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

  const clearWorkQuestion = () => {
    setActiveQuestionPrompt(null);
  };

  const appendAssistantResponse = (response: AssistantResponse) => {
    clearWorkQuestion();
    const relatedTask = response.relatedTaskId
      ? allTasks.find((task) => task.id === response.relatedTaskId)
      : undefined;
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
        {
          role: "user",
          content: response.question,
          relatedStageId: relatedStageId ?? undefined,
          relatedTaskId: response.relatedTaskId,
        },
        {
          role: "assistant",
          content: response.answer,
          relatedStageId: relatedStageId ?? undefined,
          relatedTaskId: response.relatedTaskId,
        },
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
    if (
      appState.mode === "live" &&
      appState.viewMode === "chatInput" &&
      !activeQuestionPrompt &&
      startLiveEntryFromQuestion(response.question)
    ) {
      return;
    }

    appendAssistantResponse(response);
  };

  const handleAssistantAsk = (question: string) => {
    if (appState.mode === "live" && appState.viewMode === "chatInput" && !activeQuestionPrompt) {
      const target = getLiveEntryFromQuestion(question);
      if (!target) {
        const docxArtifacts = artifacts.filter((artifact) => artifact.format === "DOCX");
        appendAssistantResponse(
          buildAssistantResponse(question, mockProject, candidates, docxArtifacts),
        );
        return;
      }

      moveToLive({
        routerSelection: target.selection,
        activeStageId: target.stageId,
        activeTaskId: target.taskId,
        taskStatusMap: buildTaskStatusMap(target.stageId, target.taskId),
      });
      return;
    }

    const docxArtifacts = artifacts.filter((artifact) => artifact.format === "DOCX");
    appendAssistantResponse(
      buildAssistantResponse(question, mockProject, candidates, docxArtifacts),
    );
  };

  const handleQuestionPrompt = (prompt: Omit<ActiveQuestionPrompt, "status">) => {
    setActiveQuestionPrompt((current) => {
      if (
        current?.status === "waiting" &&
        current.taskId === prompt.taskId &&
        current.internalStepId === prompt.internalStepId
      ) {
        return current;
      }

      return { ...prompt, status: "waiting" };
    });
    setWorkChatMessages((messages) => [
      ...messages,
      {
        role: "assistant",
        content: prompt.question,
        relatedTaskId: prompt.taskId,
        relatedInternalStepId: prompt.internalStepId,
      },
    ]);
  };

  const handleQuestionAnswer = useCallback((answer: string) => {
    const trimmed = answer.trim();
    if (!trimmed) return;

    setActiveQuestionPrompt((current) => {
      if (!current) return null;
      const key = getQuestionKey(current.taskId, current.internalStepId);
      setQuestionAnswers((answers) => ({ ...answers, [key]: trimmed }));
      setWorkChatMessages((messages) => [
        ...messages,
        {
          role: "user",
          content: trimmed,
          relatedTaskId: current.taskId,
          relatedInternalStepId: current.internalStepId,
        },
      ]);
      return null;
    });
  }, []);

  useEffect(() => {
    if (appState.mode !== "guide") return;
    if (activeQuestionPrompt?.status !== "waiting") return;
    if (currentDemoStep.type !== "chatAnswer") return;

    const scriptedAnswer =
      activeQuestionPrompt.scriptedAnswer ??
      "한국 적용 가능성과 등록가능성을 우선해서 정밀하게 좁혀줘.";
    const timer = window.setTimeout(() => {
      handleQuestionAnswer(scriptedAnswer);
    }, 1700);

    return () => window.clearTimeout(timer);
  }, [activeQuestionPrompt, appState.mode, currentDemoStep.type, handleQuestionAnswer]);

  const handleSelectStage = (stageId: string) => {
    if (suppressNextManualActionRef.current) return;

    clearWorkQuestion();
    setQuestionAnswers({});
    const stage = workflowStages.find((item) => item.id === stageId) ?? workflowStages[0];
    const firstTask = stage.tasks[0];
    moveToLive({
      activeStageId: stage.id,
      activeTaskId: firstTask.id,
      taskStatusMap: buildTaskStatusMap(stage.id, firstTask.id),
    });
  };

  const handleSelectTask = (taskId: string) => {
    if (suppressNextManualActionRef.current) return;

    clearWorkQuestion();
    setQuestionAnswers({});
    const task = allTasks.find((item) => item.id === taskId);
    if (!task) return;

    moveToLive({
      activeStageId: task.stageId,
      activeTaskId: task.id,
      activeDrawerType: "task",
      activeDrawerTaskId: task.id,
      taskStatusMap: buildTaskStatusMap(task.stageId, task.id),
    });
  };

  const walkthroughInputText =
    appState.mode === "guide" && currentDemoStep.type === "chat"
      ? currentDemoStep.text
      : appState.mode === "guide" && currentDemoStep.type === "chatAnswer"
        ? currentDemoStep.text
        : appState.mode === "guide" &&
          appState.activeTaskId === "stage-1-task-9" &&
          appState.activeDrawerType === "task"
      ? "한국 적용 가능성을 우선하고, 등록가능성을 높이는 방향으로 정밀하게 좁혀줘."
      : "아이디어는 없고, 출원 가능성이 높은 특허 공백을 추천받고 싶습니다.";

  const forcedInternalStepId =
    appState.mode === "guide" &&
    (currentDemoStep.type === "internalStep" ||
      currentDemoStep.type === "openKitchen" ||
      currentDemoStep.type === "aiQuestion" ||
      currentDemoStep.type === "chatAnswer")
      ? currentDemoStep.type === "chatAnswer"
        ? activeQuestionPrompt?.internalStepId ?? "search-intent-check"
        : currentDemoStep.internalStepId
      : null;

  const forcedOpenKitchenStepId =
    appState.mode === "guide" &&
    (currentDemoStep.type === "openKitchen" ||
      currentDemoStep.type === "aiQuestion" ||
      currentDemoStep.type === "chatAnswer")
      ? forcedInternalStepId
      : null;

  const autoOpenKitchenEnabled =
    appState.mode === "guide" &&
    (currentDemoStep.type === "openKitchen" ||
      currentDemoStep.type === "aiQuestion" ||
      currentDemoStep.type === "chatAnswer");

  return (
    <main
      onClick={handleBackgroundClick}
      className={[
        "mx-auto flex min-h-screen w-full max-w-[1720px] flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8",
        shortsCaptureMode ? "max-[640px]:gap-2 max-[640px]:px-3 max-[640px]:py-2" : "",
      ].join(" ")}
    >
      <div ref={heroRef}>
        <Header captureMode={shortsCaptureMode} />
      </div>
      <ProjectStatusBar
        project={mockProject}
        selectedStage={activeStage}
        selectedTask={activeTask}
        idle={!workViewActive}
      />
      <div className="flex justify-end" data-interactive-zone="guide-control">
        <button
          type="button"
          onClick={restartGuide}
          className="rounded-md border border-cyan-200/35 bg-cyan-300/12 px-3 py-1.5 text-xs font-semibold text-cyan-50 shadow-[0_0_18px_rgba(34,211,238,0.14)] transition hover:border-cyan-100/70 hover:bg-cyan-200/20"
        >
          자동 가이드 켜기
        </button>
      </div>

      <section className="flex flex-1 flex-col gap-4">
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
        <div
          ref={chatRef}
          className={[
            "mx-auto w-full max-w-5xl",
            shortsCaptureMode
              ? "rounded-xl shadow-[0_0_36px_rgba(34,211,238,0.24)] ring-1 ring-cyan-200/25"
              : "",
          ].join(" ")}
        >
          <ChatRouter
            mode={appState.viewMode === "heroIntro" ? "" : appState.routerSelection ?? ""}
            onModeChange={handleRouterSelection}
            onActivate={enterManualReadyMode}
            onAssistantQuestion={handleChatRouterResponse}
            activeQuestionPrompt={activeQuestionPrompt}
            onQuestionAnswer={handleQuestionAnswer}
            project={mockProject}
            candidates={candidates}
            artifacts={artifacts}
            captureMode={shortsCaptureMode}
            walkthroughMode={walkthroughMode}
            walkthroughInputText={
              activeQuestionPrompt?.status === "waiting"
                ? activeQuestionPrompt.scriptedAnswer ?? "한국 적용 가능성과 등록가능성을 우선해서 정밀하게 좁혀줘."
                : walkthroughInputText
            }
          />
        </div>
      </section>

      <AioDiscoverySummary />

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
        onClose={() => {
          clearWorkQuestion();
          moveToLive({ activeDrawerType: null, activeDrawerTaskId: null });
        }}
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
    </main>
  );
}

function buildGuideState(
  guideStep: GuideStep,
  assistantMessages: AssistantMessage[] = [],
  viewMode: ViewMode = "stageFocus",
): AppState {
  const scenario = guideScenarios[guideStep.scenarioIndex];
  const phase = scenario.phases[guideStep.phaseIndex];
  const stage = workflowStages.find((item) => item.id === phase.stageId) ?? workflowStages[0];
  const activeTaskId = phase.taskIds[guideStep.taskCursor] ?? phase.taskIds[0] ?? stage.tasks[0].id;
  const activeTask = getTaskById(stage.id, activeTaskId);

  return {
    mode: "guide",
    activeScenarioId: scenario.id,
    activeStageId: stage.id,
    activeTaskId: activeTask.id,
    viewMode,
    focusedStageId: viewMode === "stageFocus" ? stage.id : null,
    activeDrawerType: null,
    activeDrawerTaskId: null,
    assistantMessages,
    assistantRelatedStageId: null,
    assistantRelatedTaskId: null,
    routerSelection: scenario.label,
    taskStatusMap: buildTaskStatusMap(stage.id, activeTask.id),
    guideStep,
  };
}

function buildDemoState(
  step: DemoStep,
  assistantMessages: AssistantMessage[] = [],
): AppState {
  const base: AppState = {
    mode: step.type === "ready" ? "live" : "guide",
    activeScenarioId: "ai-recommend",
    activeStageId: "",
    activeTaskId: "",
    viewMode: step.type === "ready" ? "chatInput" : "heroIntro",
    focusedStageId: null,
    activeDrawerType: null,
    activeDrawerTaskId: null,
    assistantMessages,
    assistantRelatedStageId: null,
    assistantRelatedTaskId: null,
    routerSelection: null,
    taskStatusMap: {},
    guideStep: initialGuideStep,
  };

  if (step.type === "hero" || step.type === "ready") {
    return base;
  }

  if (step.type === "chat") {
    return {
      ...base,
      viewMode: "chatInput",
      routerSelection: "AI 추천 바람",
    };
  }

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
      guideStep: getGuideStepForStageTask(stage.id, lastTask.id),
    };
  }

  const taskId = "taskId" in step ? step.taskId : "stage-1-task-1";
  const task = allTasks.find((item) => item.id === taskId) ?? allTasks[0];
  const drawerOpen =
    step.type === "taskDrawer" ||
    step.type === "internalStep" ||
    step.type === "openKitchen" ||
    step.type === "aiQuestion" ||
    step.type === "chatAnswer";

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
    guideStep: getGuideStepForStageTask(task.stageId, task.id),
  };
}

function getNextGuideStep(current: GuideStep, shortsCaptureMode = false): GuideStep {
  const scenario = guideScenarios[current.scenarioIndex];
  const phase = scenario.phases[current.phaseIndex];

  if (current.taskCursor < phase.taskIds.length - 1) {
    return { ...current, taskCursor: current.taskCursor + 1 };
  }

  if (current.phaseIndex < scenario.phases.length - 1) {
    return { scenarioIndex: current.scenarioIndex, phaseIndex: current.phaseIndex + 1, taskCursor: 0 };
  }

  return {
    scenarioIndex: shortsCaptureMode ? 0 : (current.scenarioIndex + 1) % guideScenarios.length,
    phaseIndex: 0,
    taskCursor: 0,
  };
}

function buildTaskStatusMap(
  stageId: string,
  activeTaskId: string,
): Record<string, TaskStatus> {
  const statusMap: Record<string, TaskStatus> = {};
  const stageTasks = allTasks.filter((task) => task.stageId === stageId);
  const orderedTaskIds = stageTaskOrder[stageId] ?? stageTasks.map((task) => task.id);
  const activeTaskIndex = Math.max(0, orderedTaskIds.indexOf(activeTaskId));

  stageTasks.forEach((task) => {
    const taskIndex = orderedTaskIds.indexOf(task.id);
    statusMap[task.id] =
      taskIndex < activeTaskIndex
        ? "completed"
        : taskIndex === activeTaskIndex
          ? "running"
          : "pending";
  });

  return statusMap;
}

function buildCompletedTaskStatusMap(stageId: string): Record<string, TaskStatus> {
  const statusMap: Record<string, TaskStatus> = {};
  allTasks
    .filter((task) => task.stageId === stageId)
    .forEach((task) => {
      statusMap[task.id] = "completed";
    });
  return statusMap;
}

function getGuideStepForStageTask(stageId: string, taskId: string): GuideStep {
  const scenario = guideScenarios[0];
  const phaseIndex = Math.max(
    0,
    scenario.phases.findIndex((phase) => phase.stageId === stageId),
  );
  const phase = scenario.phases[phaseIndex] ?? scenario.phases[0];
  const taskCursor = Math.max(0, phase.taskIds.indexOf(taskId));

  return {
    scenarioIndex: 0,
    phaseIndex,
    taskCursor,
  };
}

function getTaskById(stageId: string, taskId: string): WorkflowTask {
  const stage = workflowStages.find((item) => item.id === stageId) ?? workflowStages[0];
  return stage.tasks.find((task) => task.id === taskId) ?? stage.tasks[0];
}

function getLiveEntry(selection: string): {
  selection: GuideScenario["label"];
  stageId: string;
  taskId: string;
  order: number;
} {
  if (selection === "개인 아이디어 있음") {
    return { selection, stageId: "stage-3", taskId: "stage-3-task-2", order: 2 };
  }

  if (selection === "출원 명세서 업로드") {
    return { selection, stageId: "stage-4", taskId: "stage-4-task-1", order: 1 };
  }

  return { selection: "AI 추천 바람", stageId: "stage-1", taskId: "stage-1-task-1", order: 1 };
}

function getLiveEntryFromQuestion(question: string): ReturnType<typeof getLiveEntry> | null {
  const normalized = question.toLowerCase();

  if (
    includesAny(normalized, [
      "명세서 업로드",
      "출원 명세서",
      "기존 명세서",
      "초안 업로드",
      "업로드",
    ])
  ) {
    return getLiveEntry("출원 명세서 업로드");
  }

  if (
    includesAny(normalized, [
      "개인 아이디어",
      "내 아이디어",
      "아이디어 있음",
      "청구항 만들어",
      "명세서 만들어",
      "청구항",
    ])
  ) {
    return getLiveEntry("개인 아이디어 있음");
  }

  if (
    includesAny(normalized, [
      "추천",
      "아이디어 없음",
      "아이디어는 없",
      "공백 후보",
      "분야 추천",
      "특허 공백",
    ])
  ) {
    return getLiveEntry("AI 추천 바람");
  }

  return null;
}

function getQuestionKey(taskId: string, internalStepId: string) {
  return `${taskId}:${internalStepId}`;
}

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}

export default App;
