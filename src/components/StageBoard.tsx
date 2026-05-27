import type { WorkflowStage } from "../types/workflow";
import { StageCard } from "./StageCard";

interface StageBoardProps {
  stages: WorkflowStage[];
  selectedStageId: string;
  selectedTaskId: string;
  demoMode: boolean;
  activeTaskIds: string[];
  onSelectStage: (stageId: string) => void;
  onSelectTask: (taskId: string) => void;
}

export function StageBoard({
  stages,
  selectedStageId,
  selectedTaskId,
  demoMode,
  activeTaskIds,
  onSelectStage,
  onSelectTask,
}: StageBoardProps) {
  return (
    <section className="relative rounded-lg border border-cyan-200/12 bg-black/24 px-4 pb-6 pt-6">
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
        <span
          className={[
            "rounded-md border px-2.5 py-1.5 text-xs",
            demoMode
              ? "border-cyan-200/35 bg-cyan-300/12 text-cyan-50"
              : "border-emerald-300/25 bg-emerald-300/10 text-emerald-100",
          ].join(" ")}
        >
          {demoMode ? "시연 모드 · UAM 항공교통관리 예시" : "Live Mode"}
        </span>
      </div>

      <div className="relative flex flex-col gap-3 md:min-h-[390px] md:flex-row md:items-center md:justify-center">
        {stages.map((stage, index) => {
          const active = stage.id === selectedStageId;

          return (
            <div
              key={stage.id}
              className={[
                "transition-all duration-700 md:basis-[15%]",
                active ? "md:basis-[44%]" : "",
                !active ? "md:max-w-[190px]" : "",
                index === 0 || index === 3 ? "md:translate-y-14" : "md:-translate-y-8",
              ].join(" ")}
            >
              <StageCard
                stage={stage}
                active={active}
                dimmed={!active}
                demoMode={demoMode}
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
}
