import { forwardRef, type MouseEvent } from "react";
import type { TaskStatus, WorkflowStage } from "../types/workflow";
import { StageCard } from "./StageCard";

interface StageBoardProps {
  stages: WorkflowStage[];
  selectedStageId: string | null;
  selectedTaskId: string;
  activeTaskIds: string[];
  taskStatusMap: Record<string, TaskStatus>;
  captureMode?: boolean;
  onSelectStage: (stageId: string) => void;
  onSelectTask: (taskId: string) => void;
}

export const StageBoard = forwardRef<HTMLElement, StageBoardProps>(function StageBoard({
  stages,
  selectedStageId,
  selectedTaskId,
  activeTaskIds,
  taskStatusMap,
  captureMode = false,
  onSelectStage,
  onSelectTask,
}, ref) {
  const hasFocusedStage = selectedStageId !== null;
  const handleStageClickCapture = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("[data-task-button-id]")) return;

    const stageCard = target.closest<HTMLElement>("[data-stage-card-id]");
    const stageId = stageCard?.dataset.stageCardId;
    if (!stageId) return;

    event.stopPropagation();
    onSelectStage(stageId);
  };

  return (
    <section
      ref={ref}
      data-interactive-zone="stage-board"
      onClickCapture={handleStageClickCapture}
      className={[
        "relative rounded-lg border border-cyan-200/12 bg-black/24 px-4 pb-6 pt-6",
        captureMode ? "max-[640px]:px-3 max-[640px]:pb-4 max-[640px]:pt-4" : "",
      ].join(" ")}
    >
      <div
        className="pointer-events-none absolute left-[5%] right-[5%] top-16 hidden h-36 rounded-t-[999px] border-t border-cyan-300/30 md:block"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-[13%] right-[13%] top-24 hidden h-24 rounded-t-[999px] border-t border-teal-200/14 md:block"
        aria-hidden="true"
      />
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase text-cyan-100/60">cockpit overview</p>
          <h2 className="text-lg font-semibold text-white">
            Stage 1 → Stage 2 → Stage 3 → Stage 4
          </h2>
        </div>
        <span className="rounded-md border border-cyan-200/35 bg-cyan-300/12 px-2.5 py-1.5 text-xs text-cyan-50">
          현재 작업 흐름
        </span>
      </div>
      {captureMode && (
        <div className="mb-3 rounded-md border border-cyan-200/20 bg-cyan-300/10 px-3 py-2 text-sm font-semibold text-cyan-50 md:hidden">
          아이디어가 없어도 후보 선별, 명세서, 기술거래 자료까지 이어집니다.
        </div>
      )}

      <div className="relative flex flex-col gap-3 md:min-h-[390px] md:flex-row md:items-center md:justify-center">
        {stages.map((stage, index) => {
          const active = hasFocusedStage && stage.id === selectedStageId;
          const displayStage: WorkflowStage = {
            ...stage,
            status: active ? "running" : "pending",
            tasks: stage.tasks.map((task) => ({
              ...task,
              status: active ? taskStatusMap[task.id] ?? "pending" : "pending",
            })),
          };

          return (
            <div
              key={stage.id}
              className={[
                "transition-all duration-700 ease-out md:basis-[14%]",
                active ? "md:z-30 md:basis-[50%] md:-translate-y-2" : "",
                hasFocusedStage && !active ? "md:z-0 md:max-w-[170px]" : "",
                hasFocusedStage && !active && (index === 0 || index === 3) ? "md:translate-y-16" : "",
                hasFocusedStage && !active && index !== 0 && index !== 3 ? "md:-translate-y-10" : "",
                !hasFocusedStage && (index === 0 || index === 3) ? "md:translate-y-10" : "",
                !hasFocusedStage && index !== 0 && index !== 3 ? "md:-translate-y-6" : "",
              ].join(" ")}
            >
              <StageCard
                stage={displayStage}
                active={active}
                dimmed={hasFocusedStage && !active}
                selectedTaskId={selectedTaskId}
                activeTaskIds={active ? activeTaskIds : []}
                onSelectStage={() => onSelectStage(stage.id)}
                onSelectTask={onSelectTask}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
});
