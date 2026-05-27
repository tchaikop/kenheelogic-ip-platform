import { CheckCircle2, FileCheck2 } from "lucide-react";
import type { RuleValidation } from "../types/workflow";

interface RuleValidationPanelProps {
  validation: RuleValidation;
}

export function RuleValidationPanel({ validation }: RuleValidationPanelProps) {
  return (
    <section className="rounded-lg border border-white/10 bg-slate-950/70 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="inline-flex items-center gap-2 font-semibold text-white">
          <FileCheck2 className="h-5 w-5 text-amber-200" />
          규칙 기반 검증
        </h2>
        <span className="rounded-md border border-emerald-300/30 bg-emerald-300/10 px-2.5 py-1 text-xs text-emerald-100">
          상태: {validation.status === "passed" ? "통과" : "확인 필요"}
        </span>
      </div>
      <ul className="space-y-2 text-sm text-slate-200">
        {validation.items.map((item) => (
          <li key={item} className="flex gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-200" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
