import type { TaskStatus } from "../types/workflow";

export const statusLabel: Record<TaskStatus, string> = {
  pending: "대기",
  running: "진행 중",
  completed: "완료",
  approval_required: "승인 필요",
  failed: "실패",
  download_ready: "다운로드",
};

export const statusClass: Record<TaskStatus, string> = {
  pending: "border-white/10 bg-white/[0.04] text-slate-300",
  running:
    "border-teal-300/70 bg-teal-300/10 text-teal-100 shadow-glow",
  completed: "border-emerald-400/30 bg-emerald-400/10 text-emerald-100",
  approval_required: "border-amber-300/60 bg-amber-300/10 text-amber-100 shadow-amberGlow",
  failed: "border-red-400/50 bg-red-400/10 text-red-100",
  download_ready: "border-sky-300/50 bg-sky-300/10 text-sky-100",
};
