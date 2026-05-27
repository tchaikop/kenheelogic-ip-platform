import { AlertTriangle, Check, Circle, Download, Play } from "lucide-react";
import type { WorkflowTask } from "../types/workflow";
import { statusClass } from "./statusStyles";

interface TaskButtonProps {
  task: WorkflowTask;
  selected: boolean;
  onClick: () => void;
}

export function TaskButton({ task, selected, onClick }: TaskButtonProps) {
  const Icon =
    task.status === "completed"
      ? Check
      : task.status === "running"
        ? Play
        : task.status === "failed"
          ? AlertTriangle
          : task.status === "download_ready"
            ? Download
            : Circle;

  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "flex min-h-12 items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs transition",
        statusClass[task.status],
        selected ? "ring-1 ring-white/55" : "hover:border-white/25",
      ].join(" ")}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="min-w-0 leading-4">
        <span className="mr-1 text-slate-400">{task.order}.</span>
        {task.name}
      </span>
    </button>
  );
}
