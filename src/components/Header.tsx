import { CircuitBoard } from "lucide-react";

interface HeaderProps {
  captureMode?: boolean;
}

export function Header({ captureMode = false }: HeaderProps) {
  return (
    <header
      className={[
        "relative overflow-hidden rounded-lg border border-cyan-200/12 bg-black/35 px-5 py-7 backdrop-blur",
        "shadow-[inset_0_0_80px_rgba(8,145,178,0.08),0_0_38px_rgba(15,23,42,0.32)]",
        captureMode ? "max-[640px]:px-4 max-[640px]:py-7" : "",
      ].join(" ")}
    >
      <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-12 bottom-0 h-px bg-gradient-to-r from-transparent via-red-300/35 to-transparent" />

      <div className="relative flex min-w-0 items-center justify-center gap-4 text-center">
        <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-cyan-300/35 bg-cyan-300/10 shadow-glow sm:flex">
          <CircuitBoard className="h-7 w-7 text-cyan-100" />
        </div>

        <div className="min-w-0">
          <p className="mx-auto w-fit rounded-full border border-cyan-200/20 bg-cyan-200/8 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-100/80">
            Patent Gap Command Center
          </p>

          <h1 className="mx-auto mt-3 max-w-6xl text-4xl font-semibold leading-[0.96] tracking-normal text-white sm:text-5xl lg:text-7xl">
            KENHEELOGIC STRATEGIC IP PLATFORM
          </h1>

          <p className="mt-4 text-lg font-medium text-cyan-50/90 sm:text-xl">
            From Patent Mapping to IP Monetization
          </p>
          <p className="mt-1 text-sm text-slate-300 sm:text-base">
            Patent Gap Analysis · Specification Generation · Technology Transfer Workflow
          </p>

          <div className="mx-auto mt-5 grid max-w-2xl gap-2 sm:grid-cols-2">
            <div className="relative rounded-md border border-red-300/55 bg-red-500/14 px-3 py-2.5 text-sm font-semibold text-red-50 shadow-[0_0_24px_rgba(248,113,113,0.25)]">
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-red-200 shadow-[0_0_12px_rgba(254,202,202,0.95)]" />
              Patent Filed: 10-2026-0095263
            </div>
            <div className="relative rounded-md border border-red-300/55 bg-red-500/14 px-3 py-2.5 text-sm font-semibold text-red-50 shadow-[0_0_24px_rgba(248,113,113,0.25)]">
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-red-200 shadow-[0_0_12px_rgba(254,202,202,0.95)]" />
              Spec Automation Patent: 10-2026-0020536
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
