import { ShieldAlert } from "lucide-react";
import type { ApprovalGate } from "../types/workflow";

interface ApprovalPanelProps {
  gates: ApprovalGate[];
}

export function ApprovalPanel({ gates }: ApprovalPanelProps) {
  return (
    <section className="rounded-lg border border-white/10 bg-slate-950/70 p-4">
      <div className="mb-3 flex items-center gap-2">
        <ShieldAlert className="h-5 w-5 text-amber-200" />
        <h2 className="font-semibold text-white">승인 액션 패널</h2>
      </div>
      <div className="space-y-3">
        {gates.map((gate) => (
          <div
            key={gate.id}
            className="rounded-md border border-white/10 bg-white/[0.035] p-3"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-slate-100">{gate.label}</span>
              <span className="rounded-md border border-amber-300/25 bg-amber-300/10 px-2 py-1 text-xs text-amber-100">
                {gate.status === "waiting" ? "대기" : "아직 필요 없음"}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {gate.actions.map((action) => (
                <button
                  key={action}
                  type="button"
                  disabled
                  className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-300 disabled:cursor-not-allowed"
                >
                  {action}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
