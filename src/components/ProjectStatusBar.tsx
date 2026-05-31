import { Clock3, RotateCcw } from "lucide-react";
import type { Project, WorkflowStage, WorkflowTask } from "../types/workflow";

interface ProjectStatusBarProps {
  project: Project;
  selectedStage: WorkflowStage;
  selectedTask: WorkflowTask;
  idle?: boolean;
}

export function ProjectStatusBar({
  project,
  selectedStage,
  selectedTask,
  idle = false,
}: ProjectStatusBarProps) {
  const stageBase = ((selectedStage.order - 1) / 4) * 100;
  const taskRatio = selectedStage.tasks.length
    ? selectedTask.order / selectedStage.tasks.length
    : 0;
  const progressPercent = idle ? 0 : Math.min(100, Math.round(stageBase + taskRatio * 25));
  const projectLabel = idle ? "새 IP 작업을 시작하세요" : project.title;
  const stageLabel = idle ? "작업 시작 대기" : `Stage ${selectedStage.order} / ${selectedStage.title}`;
  const taskLabel = idle ? "입력 대기" : `${selectedTask.order}. ${selectedTask.name}`;

  return (
    <section className="rounded-lg border border-white/10 bg-slate-950/70 p-4">
      <div className="grid gap-3 text-sm md:grid-cols-2 xl:grid-cols-[1.4fr_0.9fr_0.9fr_0.7fr]">
        <StatusItem label="프로젝트" value={projectLabel} />
        <StatusItem label="현재 단계" value={stageLabel} />
        <StatusItem label="현재 소작업" value={taskLabel} />
        <StatusItem label="진행률" value={`${progressPercent}%`} />
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-teal-300 via-emerald-300 to-amber-200 transition-all duration-700"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1">
        {[1, 2, 3, 4].map((order) => (
          <div
            key={order}
            className={[
              "h-1.5 rounded-full transition-colors",
              !idle && order <= selectedStage.order ? "bg-cyan-200" : "bg-white/10",
            ].join(" ")}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-300">
        {idle ? (
          <>
            <Meta label="상태" value="작업 시작 전" />
            <Meta label="입력" value="하단 콘솔에서 선택 또는 질문" />
            <Meta label="데모" value="자동 가이드 진행 가능" />
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
              <Clock3 className="h-3.5 w-3.5" />
              마지막 저장 {project.lastSavedAt}
            </span>
            <Meta label="상태" value="작업 진행" />
            <Meta label="데이터 기준일" value={project.dataSnapshotDate} />
            <Meta label="모델" value={project.modelVersion} />
            <Meta label="프롬프트" value={project.promptVersion} />
            <Meta label="검색식" value={project.searchQueryVersion} />
            <Meta label="제어 구조" value="소작업 단위 검증" />
            <button className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-teal-300/25 bg-teal-300/10 px-2.5 py-1.5 text-teal-100">
              <RotateCcw className="h-3.5 w-3.5" />
              마지막 완료 단계에서 재개
            </button>
          </>
        )}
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
