import { useEffect, useMemo, useState } from "react";
import { Header } from "./components/Header";
import { ChatRouter } from "./components/ChatRouter";
import { ProjectStatusBar } from "./components/ProjectStatusBar";
import { StageBoard } from "./components/StageBoard";
import { ControlPanel } from "./components/ControlPanel";
import {
  artifacts,
  candidates,
  mockProject,
  workflowStages,
} from "./data/mockWorkflow";

const demoSequence = [
  {
    stageId: "stage-1",
    taskOrders: [4, 5, 6, 12],
    inspectOrder: 4,
    caption: "검색식 생성 → IPC/CPC 후보 생성 → 정책자료 조사 → 특허밀도 산출",
  },
  {
    stageId: "stage-2",
    taskOrders: [1, 12, 13, 20],
    inspectOrder: 12,
    caption: "후보군 생성 → 출원가치 점수 계산 → 10/137 candidates shown → 사용자 승인 대기",
  },
  {
    stageId: "stage-3",
    taskOrders: [2, 3, 23, 24],
    inspectOrder: 23,
    caption: "청구항 트리 생성 → 전역 심볼 테이블 생성 → RQI 산출 → 보정 → RQI 91",
  },
  {
    stageId: "stage-4",
    taskOrders: [14, 16, 18, 24],
    inspectOrder: 18,
    caption: "기술거래소 등록자료 생성 → 타깃 기업 10곳 조사 → 비기밀 제안서 생성",
  },
];

function App() {
  const initialTask = workflowStages[0].tasks[3];
  const [demoMode, setDemoMode] = useState(true);
  const [demoStep, setDemoStep] = useState(0);
  const [demoTaskCursor, setDemoTaskCursor] = useState(0);
  const [selectedTaskId, setSelectedTaskId] = useState(initialTask.id);
  const [selectedStageId, setSelectedStageId] = useState(workflowStages[0].id);
  const [liveDrawerOpen, setLiveDrawerOpen] = useState(false);
  const [routerMode, setRouterMode] = useState("AI 추천 바람");

  const demoStage = demoSequence[demoStep];
  const demoStageData =
    workflowStages.find((stage) => stage.id === demoStage.stageId) ??
    workflowStages[0];
  const inspectIndex = Math.max(
    0,
    demoStage.taskOrders.findIndex((order) => order === demoStage.inspectOrder),
  );
  const openCursor = Math.min(
    inspectIndex + 1,
    Math.max(0, demoStage.taskOrders.length - 2),
  );
  const autoDrawerOpen =
    demoMode &&
    demoTaskCursor >= openCursor &&
    demoTaskCursor <= openCursor + 1;
  const demoTaskIds = demoStage.taskOrders
    .slice(0, demoTaskCursor + 1)
    .map((order) => demoStageData.tasks[order - 1]?.id)
    .filter(Boolean);
  const inspectTaskId = demoStageData.tasks[demoStage.inspectOrder - 1]?.id;
  const demoTaskId =
    autoDrawerOpen && inspectTaskId
      ? inspectTaskId
      : demoTaskIds[demoTaskIds.length - 1] ?? demoStageData.tasks[0].id;

  useEffect(() => {
    if (!demoMode) return;

    const timer = window.setInterval(() => {
      setDemoTaskCursor((cursor) => {
        if (cursor < demoStage.taskOrders.length - 1) {
          return cursor + 1;
        }

        setDemoStep((step) => (step + 1) % demoSequence.length);
        return 0;
      });
    }, 1900);

    return () => window.clearInterval(timer);
  }, [demoMode, demoStage.taskOrders.length]);

  const activeStageId = demoMode ? demoStage.stageId : selectedStageId;
  const activeTaskId = demoMode ? demoTaskId : selectedTaskId;
  const activeTaskIds = demoMode
    ? [
        ...new Set([
          ...demoTaskIds,
          ...(autoDrawerOpen && inspectTaskId ? [inspectTaskId] : []),
        ]),
      ]
    : [selectedTaskId];

  const selectedTask = useMemo(
    () =>
      workflowStages
        .flatMap((stage) => stage.tasks)
        .find((task) => task.id === activeTaskId) ?? initialTask,
    [activeTaskId, initialTask],
  );

  const selectedStage = useMemo(
    () =>
      workflowStages.find((stage) => stage.id === activeStageId) ??
      workflowStages[0],
    [activeStageId],
  );

  const stopDemo = () => {
    if (demoMode) {
      setDemoMode(false);
      setSelectedStageId(demoStage.stageId);
      setSelectedTaskId(demoTaskId);
      setLiveDrawerOpen(false);
    }
  };

  const handleSelectStage = (stageId: string) => {
    stopDemo();
    setSelectedStageId(stageId);
    setLiveDrawerOpen(false);
  };

  const handleSelectTask = (taskId: string) => {
    stopDemo();
    const nextTask = workflowStages
      .flatMap((stage) => stage.tasks)
      .find((task) => task.id === taskId);

    if (nextTask) {
      setSelectedStageId(nextTask.stageId);
      setSelectedTaskId(taskId);
      setLiveDrawerOpen(true);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1720px] flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8">
      <Header />
      <ProjectStatusBar project={mockProject} selectedTask={selectedTask} />

      <section className="flex flex-1 flex-col gap-4">
        <StageBoard
          stages={workflowStages}
          selectedStageId={activeStageId}
          selectedTaskId={activeTaskId}
          demoMode={demoMode}
          activeTaskIds={activeTaskIds}
          onSelectStage={handleSelectStage}
          onSelectTask={handleSelectTask}
        />
        <div className="mx-auto w-full max-w-5xl">
          <ChatRouter
            mode={routerMode}
            onModeChange={setRouterMode}
            onActivate={stopDemo}
            project={mockProject}
            candidates={candidates}
            artifacts={artifacts}
          />
        </div>
      </section>

      <ControlPanel
        stage={selectedStage}
        task={selectedTask}
        artifacts={artifacts}
        candidates={candidates}
        demoMode={demoMode}
        demoCaption={demoStage.caption}
        drawerOpen={demoMode ? autoDrawerOpen : liveDrawerOpen}
        onClose={() => {
          if (demoMode) {
            stopDemo();
          } else {
            setLiveDrawerOpen(false);
          }
        }}
        onSelectTask={handleSelectTask}
      />
    </main>
  );
}

export default App;
