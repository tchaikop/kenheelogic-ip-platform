import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "./components/Header";
import {
  ChatRouter,
  buildAssistantResponse,
  type AssistantResponse,
} from "./components/ChatRouter";
import { ProjectStatusBar } from "./components/ProjectStatusBar";
import { StageBoard } from "./components/StageBoard";
import { ControlPanel } from "./components/ControlPanel";
import { AssistantDrawer, type AssistantMessage } from "./components/AssistantDrawer";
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

interface GuidePhase {
  stageId: string;
  taskOrders: number[];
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

interface AppState {
  mode: RunMode;
  activeScenarioId: ScenarioId;
  activeStageId: string;
  activeTaskId: string;
  activeDrawerType: DrawerType;
  activeDrawerTaskId: string | null;
  assistantMessages: AssistantMessage[];
  assistantRelatedStageId: string | null;
  assistantRelatedTaskId: string | null;
  routerSelection: GuideScenario["label"] | null;
  taskStatusMap: Record<string, TaskStatus>;
  guideStep: GuideStep;
}

const guideScenarios: GuideScenario[] = [
  {
    id: "ai-recommend",
    label: "AI 추천 바람",
    phases: [
      { stageId: "stage-1", taskOrders: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
    ],
  },
];

const allTasks = workflowStages.flatMap((stage) => stage.tasks);
const initialGuideStep: GuideStep = { scenarioIndex: 0, phaseIndex: 0, taskCursor: 0 };

function App() {
  const stageRef = useRef<HTMLElement | null>(null);
  const chatRef = useRef<HTMLDivElement | null>(null);
  const [appState, setAppState] = useState<AppState>(() =>
    buildGuideState(initialGuideStep),
  );
  const shortsCaptureMode = useMemo(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("capture") === "shorts";
  }, []);
  const walkthroughMode = appState.mode === "guide";

  const stopAutoGuide = useCallback(() => {
    setAppState((current) =>
      current.mode === "guide"
        ? {
            ...current,
            mode: "live",
          }
        : current,
    );
  }, []);

  useEffect(() => {
    const stopOnUserInput = () => {
      stopAutoGuide();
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
  }, [stopAutoGuide]);

  useEffect(() => {
    if (appState.mode !== "guide") return;

    const isCollectionTask = appState.activeTaskId === "stage-1-task-9";
    const delay = isCollectionTask
      ? 23000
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
  }, [appState.activeTaskId, appState.guideStep.taskCursor, appState.mode, shortsCaptureMode]);

  useEffect(() => {
    if (appState.mode !== "guide") return;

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
    appState.activeTaskId,
    shortsCaptureMode,
  ]);

  useEffect(() => {
    if (appState.mode !== "guide") return;

    const target =
      appState.guideStep.phaseIndex === 0 &&
      appState.guideStep.taskCursor === 0 &&
      appState.activeDrawerType === null
        ? chatRef.current
        : stageRef.current;

    const focusDelay =
      appState.guideStep.scenarioIndex === 0 &&
      appState.guideStep.phaseIndex === 0 &&
      appState.guideStep.taskCursor === 0 &&
      appState.activeDrawerType === null
        ? 2800
        : 120;

    const timer = window.setTimeout(() => {
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, focusDelay);

    return () => window.clearTimeout(timer);
  }, [
    appState.activeDrawerType,
    appState.activeStageId,
    appState.activeTaskId,
    appState.guideStep.phaseIndex,
    appState.guideStep.taskCursor,
    appState.mode,
    shortsCaptureMode,
  ]);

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
    .filter(([, status]) => status === "running" || status === "completed")
    .map(([taskId]) => taskId);

  const moveToLive = (patch: Partial<AppState> = {}) => {
    setAppState((current) => ({
      ...current,
      mode: "live",
      activeDrawerType: null,
      activeDrawerTaskId: null,
      ...patch,
    }));
  };

  const appendAssistantResponse = (response: AssistantResponse) => {
    const relatedTask = response.relatedTaskId
      ? allTasks.find((task) => task.id === response.relatedTaskId)
      : undefined;
    const relatedStageId = response.relatedStageId ?? relatedTask?.stageId ?? null;

    setAppState((current) => ({
      ...current,
      mode: "live",
      activeDrawerType: "assistant",
      activeDrawerTaskId: null,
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
      taskStatusMap: relatedTask
        ? buildTaskStatusMap(relatedTask.stageId, [relatedTask.order], 0)
        : current.taskStatusMap,
    }));
  };

  const handleRouterSelection = (selection: string) => {
    const target = getLiveEntry(selection);
    moveToLive({
      routerSelection: target.selection,
      activeStageId: target.stageId,
      activeTaskId: target.taskId,
      taskStatusMap: buildTaskStatusMap(target.stageId, [target.order], 0),
    });
  };

  const handleAssistantAsk = (question: string) => {
    const docxArtifacts = artifacts.filter((artifact) => artifact.format === "DOCX");
    appendAssistantResponse(
      buildAssistantResponse(question, mockProject, candidates, docxArtifacts),
    );
  };

  const handleSelectStage = (stageId: string) => {
    const stage = workflowStages.find((item) => item.id === stageId) ?? workflowStages[0];
    const firstTask = stage.tasks[0];
    moveToLive({
      activeStageId: stage.id,
      activeTaskId: firstTask.id,
      taskStatusMap: buildTaskStatusMap(stage.id, [firstTask.order], 0),
    });
  };

  const handleSelectTask = (taskId: string) => {
    const task = allTasks.find((item) => item.id === taskId);
    if (!task) return;

    moveToLive({
      activeStageId: task.stageId,
      activeTaskId: task.id,
      activeDrawerType: "task",
      activeDrawerTaskId: task.id,
      taskStatusMap: buildTaskStatusMap(task.stageId, [task.order], 0),
    });
  };

  const walkthroughInputText =
    appState.mode === "guide" &&
    appState.activeTaskId === "stage-1-task-9" &&
    appState.activeDrawerType === "task"
      ? "한국 적용 가능성을 우선하고, 등록가능성을 높이는 방향으로 정밀하게 좁혀줘."
      : "아이디어는 없고, 출원 가능성이 높은 특허 공백을 추천받고 싶습니다.";

  return (
    <main
      className={[
        "mx-auto flex min-h-screen w-full max-w-[1720px] flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8",
        shortsCaptureMode ? "max-[640px]:gap-2 max-[640px]:px-3 max-[640px]:py-2" : "",
      ].join(" ")}
    >
      <Header captureMode={shortsCaptureMode} />
      <ProjectStatusBar
        project={mockProject}
        selectedStage={activeStage}
        selectedTask={activeTask}
      />

      <section className="flex flex-1 flex-col gap-4">
        <StageBoard
          ref={stageRef}
          stages={workflowStages}
          selectedStageId={appState.activeStageId}
          selectedTaskId={appState.activeTaskId}
          activeTaskIds={activeTaskIds}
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
            mode={appState.routerSelection ?? ""}
            onModeChange={handleRouterSelection}
            onActivate={stopAutoGuide}
            onAssistantQuestion={appendAssistantResponse}
            project={mockProject}
            candidates={candidates}
            artifacts={artifacts}
            captureMode={shortsCaptureMode}
            walkthroughMode={walkthroughMode}
            walkthroughInputText={walkthroughInputText}
          />
        </div>
      </section>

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
        onClose={() => moveToLive({ activeDrawerType: null, activeDrawerTaskId: null })}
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
): AppState {
  const scenario = guideScenarios[guideStep.scenarioIndex];
  const phase = scenario.phases[guideStep.phaseIndex];
  const stage = workflowStages.find((item) => item.id === phase.stageId) ?? workflowStages[0];
  const activeOrder = phase.taskOrders[guideStep.taskCursor] ?? phase.taskOrders[0];
  const activeTask = getTaskByOrder(stage.id, activeOrder);

  return {
    mode: "guide",
    activeScenarioId: scenario.id,
    activeStageId: stage.id,
    activeTaskId: activeTask.id,
    activeDrawerType: null,
    activeDrawerTaskId: null,
    assistantMessages,
    assistantRelatedStageId: null,
    assistantRelatedTaskId: null,
    routerSelection: scenario.label,
    taskStatusMap: buildTaskStatusMap(stage.id, phase.taskOrders, guideStep.taskCursor),
    guideStep,
  };
}

function getNextGuideStep(current: GuideStep, shortsCaptureMode = false): GuideStep {
  const scenario = guideScenarios[current.scenarioIndex];
  const phase = scenario.phases[current.phaseIndex];

  if (current.taskCursor < phase.taskOrders.length - 1) {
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
  taskOrders: number[],
  taskCursor: number,
): Record<string, TaskStatus> {
  const statusMap: Record<string, TaskStatus> = {};
  const stageTasks = allTasks.filter((task) => task.stageId === stageId);

  stageTasks.forEach((task) => {
    statusMap[task.id] = "pending";
  });

  taskOrders.forEach((order, index) => {
    const task = getTaskByOrder(stageId, order);
    statusMap[task.id] = index < taskCursor ? "completed" : index === taskCursor ? "running" : "pending";
  });

  return statusMap;
}

function getTaskByOrder(stageId: string, order: number): WorkflowTask {
  const stage = workflowStages.find((item) => item.id === stageId) ?? workflowStages[0];
  return stage.tasks[order - 1] ?? stage.tasks[0];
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

  return { selection: "AI 추천 바람", stageId: "stage-1", taskId: "stage-1-task-4", order: 4 };
}

export default App;
