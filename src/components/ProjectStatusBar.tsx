import { Clock3, RotateCcw } from "lucide-react";
import type { Project, WorkflowTask } from "../types/workflow";

interface ProjectStatusBarProps {
  project: Project;
  selectedTask: WorkflowTask;
}

export function ProjectStatusBar({ project, selectedTask }: ProjectStatusBarProps) {
  const progressPercent = Math.round(
    (project.progressCurrent / project.progressTotal) * 100,
  );

  return (
    <section className="rounded-lg border border-white/10 bg-slate-950/70 p-4">
      <div className="grid gap-3 text-sm md:grid-cols-2 xl:grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr]">
        <StatusItem label="프로젝트명" value={project.title} />
        <StatusItem label="현재 단계" value="Stage 1" />
        <StatusItem label="현재 작업" value={selectedTask.name} />
        <StatusItem label="진행률" value={`${project.progressCurrent} / ${project.progressTotal}`} />
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-teal-300 via-emerald-300 to-amber-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-300">
        <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
          <Clock3 className="h-3.5 w-3.5" />
          마지막 저장: {project.lastSavedAt}
        </span>
        <Meta label="데이터 기준일" value={project.dataSnapshotDate} />
        <Meta label="모델" value={project.modelVersion} />
        <Meta label="프롬프트" value={project.promptVersion} />
        <Meta label="검색식" value={project.searchQueryVersion} />
        <button className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-teal-300/25 bg-teal-300/10 px-2.5 py-1.5 text-teal-100">
          <RotateCcw className="h-3.5 w-3.5" />
          마지막 완료 단계에서 재개
        </button>
      </div>
    </section>
  );
}

function StatusItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-md border border-white/10 bg-white/[0.035] px-3 py-2">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-1 truncate font-medium text-slate-100">{value}</div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <span className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
      {label}: {value}
    </span>
  );
}
