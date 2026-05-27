import { CircuitBoard } from "lucide-react";

export function Header() {
  return (
    <header className="rounded-lg border border-cyan-200/12 bg-black/30 px-5 py-5 backdrop-blur">
      <div className="flex min-w-0 items-center justify-center gap-4 text-center">
        <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-cyan-300/35 bg-cyan-300/10 shadow-glow sm:flex">
          <CircuitBoard className="h-7 w-7 text-cyan-100" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-100/70">
            KENHEELOGIC IP PLATFORM
          </p>
          <h1 className="mt-1 text-4xl font-semibold tracking-normal text-white lg:text-6xl">
            PATENT GAP COMMAND CENTER
          </h1>
          <p className="mt-2 text-lg text-cyan-50/85">
            From Patent Mapping to IP Monetization
          </p>
          <p className="mt-1 text-sm text-slate-300">
            Patent Gap Analysis · Specification Generation · Technology Transfer
            Workflow
          </p>
        </div>
      </div>
    </header>
  );
}
