import type { WorkflowStage } from "../types/workflow";
import { statusClass, statusLabel } from "./statusStyles";

const stageFooterTitles: Record<number, string> = {
  1: "특허 공백 지도 생성",
  2: "후보 랭킹·출원 포트폴리오",
  3: "등록가능성 기반 명세서 생성",
  4: "기술거래·매각 자료 생성",
};

interface StageCardProps {
  stage: WorkflowStage;
  active: boolean;
  dimmed: boolean;
  demoMode: boolean;
  selectedTaskId: string;
  activeTaskIds: string[];
  onSelectStage: () => void;
  onSelectTask: (taskId: string) => void;
}

export function StageCard({
  stage,
  active,
  dimmed,
  demoMode,
  selectedTaskId,
  activeTaskIds,
  onSelectStage,
  onSelectTask,
}: StageCardProps) {
  const running = stage.status === "running" || active;
  const footerTitle = stageFooterTitles[stage.order] ?? stage.title;
  const previewTasks = getPreviewTasks(stage, activeTaskIds, active);

  return (
    <article
      onClick={onSelectStage}
      className={[
        "group flex min-h-[235px] cursor-pointer flex-col rounded-lg border bg-slate-950/70 p-4 backdrop-blur transition-all duration-700",
        "shadow-[0_0_0_1px_rgba(255,255,255,0.03),0_0_24px_rgba(34,211,238,0.06)]",
        running
          ? "border-cyan-200/55 shadow-[0_0_0_1px_rgba(34,211,238,0.25),0_0_40px_rgba(20,184,166,0.24)]"
          : "border-cyan-100/12",
        active ? "z-20 md:scale-[1.22]" : "",
        dimmed ? "z-0 opacity-55 md:scale-[0.58]" : "opacity-100",
      ].join(" ")}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={[
                "h-2 w-2 rounded-full",
                running ? "animate-soft-pulse bg-cyan-200" : "bg-cyan-200/35",
              ].join(" ")}
            />
            <span className="text-xs font-medium uppercase text-cyan-100/65">
              Instrument module
            </span>
          </div>
          <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-300">
            {stage.subtitle}
          </p>
        </div>
        <span
          className={[
            "shrink-0 rounded-md border px-2.5 py-1 text-xs",
            statusClass[stage.status],
          ].join(" ")}
        >
          {demoMode && active ? "demo focus" : statusLabel[stage.status]}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2">
        {previewTasks.map((task) => {
          const lit = activeTaskIds.includes(task.id) || task.id === selectedTaskId;

          return (
            <button
              key={task.id}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onSelectTask(task.id);
              }}
              className={[
                "rounded-md border px-2.5 py-1.5 text-left text-xs transition",
                lit
                  ? "border-cyan-100/70 bg-cyan-300/15 text-cyan-50 shadow-glow"
                  : "border-white/10 bg-white/[0.035] text-slate-300",
              ].join(" ")}
            >
              <span className="text-slate-500">{task.order}. </span>
              {task.name}
            </button>
          );
        })}
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onSelectStage();
          }}
          className="mt-auto rounded-md border border-cyan-200/20 bg-cyan-300/[0.08] px-2.5 py-1.5 text-xs text-cyan-100 transition hover:border-cyan-200/45"
        >
          전체 작업 보기
        </button>
      </div>

      <footer className="mt-4 rounded-lg border border-white/10 bg-black/25 p-3">
        <div className="flex items-center gap-3">
          <span
            className={[
              "inline-flex shrink-0 items-center rounded-md border px-2.5 py-1 text-xs font-semibold tracking-normal",
              running
                ? "border-cyan-200/55 bg-cyan-300/12 text-cyan-50"
                : "border-white/[0.12] bg-white/[0.045] text-slate-300",
            ].join(" ")}
          >
            Stage {stage.order}
          </span>
          <div className="h-px flex-1 bg-gradient-to-r from-cyan-200/35 to-transparent" />
        </div>
        <h3 className="mt-2 text-base font-semibold leading-6 text-white sm:text-lg">
          {footerTitle}
        </h3>
        <div className="mt-2 grid grid-cols-4 gap-1" aria-hidden="true">
          {[1, 2, 3, 4].map((order) => (
            <span
              key={order}
              className={[
                "h-1 rounded-full",
                order <= stage.order
                  ? running && order === stage.order
                    ? "bg-cyan-200"
                    : "bg-slate-400/70"
                  : "bg-white/10",
              ].join(" ")}
            />
          ))}
        </div>
      </footer>
    </article>
  );
}

function getPreviewTasks(
  stage: WorkflowStage,
  activeTaskIds: string[],
  active: boolean,
) {
  const activeTasks = stage.tasks.filter((task) => activeTaskIds.includes(task.id));
  const runningTasks = stage.tasks.filter((task) => task.status === "running");
  const completedTask = stage.tasks
    .filter((task) => task.status === "completed")
    .slice(-1);
  const pendingTasks = stage.tasks
    .filter((task) => task.status === "pending")
    .slice(0, active ? 4 : 2);

  const merged = [...activeTasks, ...runningTasks, ...completedTask, ...pendingTasks];
  const unique = merged.filter(
    (task, index, tasks) => tasks.findIndex((item) => item.id === task.id) === index,
  );

  return unique.slice(0, active ? 4 : 2);
}
