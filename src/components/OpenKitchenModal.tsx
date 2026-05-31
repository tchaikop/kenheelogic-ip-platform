import {
  Activity,
  ArrowRight,
  BarChart3,
  Database,
  FileText,
  Globe2,
  Layers3,
  Search,
  Table2,
  X,
} from "lucide-react";

type OutputTable = {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
};

type FormulaBlock = {
  title: string;
  expression: string;
  result: string;
};

export type OpenKitchenScene = "search" | "calculate" | "draft" | "package";

export type OpenKitchenStep = {
  id: string;
  title: string;
  purpose: string;
  status: string;
  detail: string;
  visibleWork?: string[];
  tables?: OutputTable[];
  formulas?: FormulaBlock[];
  outputSummary?: string;
};

type WorkbenchPreset = {
  scene: OpenKitchenScene;
  headline: string;
  activeTab: string;
  url: string;
  command: string;
  browserTabs: string[];
  sourceCards: Array<{ label: string; value: string; progress: string }>;
  logs: string[];
  stream: Array<{ title: string; file: string; progress: string }>;
  table: OutputTable;
  evidence: Array<{ label: string; value: string }>;
  statusTiles: Array<{ label: string; value: string }>;
  agentSteps: Array<{ label: string; detail: string }>;
  terminalLines: string[];
};

interface OpenKitchenModalProps {
  open: boolean;
  step: OpenKitchenStep | null;
  answer?: string;
  waitingForAnswer?: boolean;
  onClose: () => void;
}

export function OpenKitchenModal({
  open,
  step,
  answer,
  waitingForAnswer = false,
  onClose,
}: OpenKitchenModalProps) {
  if (!open || !step) return null;

  const scene = inferOpenKitchenScene(step);
  const preset = buildWorkbenchPreset(step, scene, Boolean(answer), waitingForAnswer);

  return (
    <div className="fixed inset-0 z-[120] pointer-events-auto" data-interactive-zone="research-workbench">
      <WorkbenchMotionStyles />
      <div className="absolute inset-0 bg-slate-950/78 backdrop-blur-[4px]" aria-hidden="true" />
      <section className="absolute inset-x-4 top-[4vh] mx-auto flex max-h-[90vh] max-w-[1380px] flex-col overflow-hidden rounded-[32px] border-2 border-fuchsia-300/85 bg-[#12001d] text-cyan-50 shadow-[0_44px_180px_rgba(88,28,135,0.9),0_0_120px_rgba(217,70,239,0.55)]">
        <header className="border-b border-fuchsia-200/25 bg-gradient-to-r from-fuchsia-600/38 via-cyan-400/18 to-blue-600/22 px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-cyan-100/60 bg-cyan-100 text-[#160022] shadow-[0_0_38px_rgba(34,211,238,0.5)]">
                {scene === "calculate" ? <BarChart3 className="h-7 w-7" /> : scene === "draft" ? <FileText className="h-7 w-7" /> : scene === "package" ? <Layers3 className="h-7 w-7" /> : <Search className="h-7 w-7" />}
                <span className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-fuchsia-300 shadow-[0_0_20px_rgba(217,70,239,0.95)]" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-fuchsia-100/40 bg-fuchsia-200/14 px-3 py-1 text-[11px] font-black uppercase tracking-[0.22em] text-fuchsia-50">
                    LIVE RESEARCH WORKBENCH
                  </span>
                  <span className="rounded-full border border-cyan-200/40 bg-cyan-200/12 px-2.5 py-1 text-xs font-bold text-cyan-50">
                    {preset.headline}
                  </span>
                  <span className="rounded-full border border-emerald-300/40 bg-emerald-300/12 px-2.5 py-1 text-xs font-bold text-emerald-100">
                    {answer ? "사용자 기준 반영" : waitingForAnswer ? "입력 대기" : "처리 중"}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-black text-white">{step.title} · {sceneLabel(scene)} 작업실</h2>
                <p className="mt-1 text-sm leading-6 text-fuchsia-50/78">
                  소작업마다 자료 접근, 검색 실행, 중간 산출, 검증 패널이 같은 실행 로직으로 열립니다.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-fuchsia-100/40 bg-white/10 px-3 py-2 text-xs font-semibold text-fuchsia-50 transition hover:bg-white/18"
              aria-label="Close research workbench"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="overflow-y-auto p-5">
          <div className="grid gap-4 lg:grid-cols-[270px_minmax(0,1fr)_310px]">
            <LiveActivityRail items={preset.logs} waitingForAnswer={waitingForAnswer} />

            <main className="min-w-0 rounded-2xl border border-fuchsia-200/25 bg-slate-950/78 p-4 shadow-[inset_0_0_50px_rgba(217,70,239,0.12)]">
              <StatusTiles items={preset.statusTiles} />
              <AgentExecutionLayer preset={preset} />
              <BrowserWorkbench preset={preset} />
              <SourceGrid cards={preset.sourceCards} />
              <StreamGrid items={preset.stream} />
              <Table {...preset.table} />
            </main>

            <EvidencePanel items={preset.evidence} stepId={step.id} preset={preset} />
          </div>

          {answer && <Reflection answer={answer} scene={scene} />}
          <FlowStrip waitingForAnswer={waitingForAnswer} hasAnswer={Boolean(answer)} />
        </div>
      </section>
    </div>
  );
}

function WorkbenchMotionStyles() {
  return (
    <style>
      {`
        @keyframes workbenchPacket { 0% { transform: translateX(0); opacity: .15; } 18% { opacity: 1; } 100% { transform: translateX(270px); opacity: .2; } }
        @keyframes workbenchScan { 0% { transform: translateY(-12px); opacity: .1; } 35% { opacity: .75; } 100% { transform: translateY(220px); opacity: .05; } }
        @keyframes workbenchBlink { 0%, 100% { opacity: .38; } 50% { opacity: 1; } }
        @keyframes workbenchFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        .workbench-packet { animation: workbenchPacket 2.4s linear infinite; }
        .workbench-packet-delay-1 { animation-delay: .55s; }
        .workbench-packet-delay-2 { animation-delay: 1.15s; }
        .workbench-scan { animation: workbenchScan 3.2s ease-in-out infinite; }
        .workbench-blink { animation: workbenchBlink 1.25s ease-in-out infinite; }
        .workbench-float { animation: workbenchFloat 2.8s ease-in-out infinite; }
      `}
    </style>
  );
}

function StatusTiles({ items }: { items: Array<{ label: string; value: string }> }) {
  return (
    <section className="grid gap-2 rounded-2xl border border-cyan-200/20 bg-white/[0.07] p-3 text-xs md:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-cyan-200/20 bg-cyan-300/10 px-3 py-2">
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-70">{item.label}</div>
          <div className="mt-1 font-black leading-5">{item.value}</div>
        </div>
      ))}
    </section>
  );
}

function AgentExecutionLayer({ preset }: { preset: WorkbenchPreset }) {
  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-fuchsia-200/25 bg-black/32 p-3">
      <div className="mb-3 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-black text-fuchsia-100">
          <Activity className="h-4 w-4" />
          실행 중인 작업 경로
        </div>
        <span className="rounded-full border border-cyan-200/25 bg-cyan-300/10 px-2 py-1 text-[11px] font-bold text-cyan-100">
          source → extract → normalize → output
        </span>
      </div>
      <div className="relative grid gap-3 md:grid-cols-4">
        <div className="pointer-events-none absolute left-6 right-6 top-1/2 hidden h-px -translate-y-1/2 bg-cyan-200/20 md:block" />
        <span className="workbench-packet pointer-events-none absolute left-8 top-1/2 hidden h-2 w-8 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.9)] md:block" />
        <span className="workbench-packet workbench-packet-delay-1 pointer-events-none absolute left-8 top-1/2 hidden h-2 w-8 -translate-y-1/2 rounded-full bg-fuchsia-300 shadow-[0_0_18px_rgba(217,70,239,0.9)] md:block" />
        <span className="workbench-packet workbench-packet-delay-2 pointer-events-none absolute left-8 top-1/2 hidden h-2 w-8 -translate-y-1/2 rounded-full bg-emerald-300 shadow-[0_0_18px_rgba(52,211,153,0.9)] md:block" />
        {preset.agentSteps.map((step, index) => (
          <div key={step.label} className="relative rounded-2xl border border-cyan-200/16 bg-slate-950/80 p-3 shadow-[0_0_22px_rgba(34,211,238,0.08)]">
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-cyan-200/40 bg-cyan-300/12 text-xs font-black text-cyan-100">{index + 1}</span>
              <span className="text-xs font-black text-white">{step.label}</span>
            </div>
            <div className="text-[11px] leading-5 text-cyan-50/70">{step.detail}</div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-fuchsia-300" style={{ width: `${62 + index * 9}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function LiveActivityRail({ items, waitingForAnswer }: { items: string[]; waitingForAnswer: boolean }) {
  return (
    <aside className="rounded-2xl border border-fuchsia-100/20 bg-black/34 p-3 text-xs">
      <div className="mb-3 flex items-center gap-2 font-black text-fuchsia-100">
        <Activity className="h-4 w-4" />
        실시간 처리 로그
      </div>
      <div className="grid gap-2">
        {items.map((item, index) => {
          const active = index === items.length - 1;
          return (
            <div
              key={item}
              className={[
                "rounded-xl border px-2 py-2",
                active
                  ? waitingForAnswer
                    ? "border-amber-300/45 bg-amber-300/14 text-amber-50 shadow-[0_0_18px_rgba(251,191,36,0.18)]"
                    : "border-cyan-300/45 bg-cyan-300/12 text-cyan-50 shadow-[0_0_18px_rgba(34,211,238,0.18)]"
                  : "border-emerald-300/20 bg-emerald-300/8 text-emerald-50",
              ].join(" ")}
            >
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-cyan-300 animate-pulse" />
                <b>{item}</b>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

function BrowserWorkbench({ preset }: { preset: WorkbenchPreset }) {
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-cyan-200/18 bg-slate-950">
      <div className="flex items-center gap-2 border-b border-cyan-200/12 bg-slate-900/80 px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
        <div className="ml-2 flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-cyan-200/16 bg-cyan-50 px-3 py-1.5 font-mono text-[11px] text-slate-900">
          <Globe2 className="h-3.5 w-3.5 shrink-0 text-cyan-700" />
          <span className="truncate">{preset.url}</span>
        </div>
        <span className="workbench-blink rounded-full border border-emerald-300/35 bg-emerald-300/12 px-2 py-1 text-[10px] font-black text-emerald-100">LIVE</span>
      </div>
      <div className="border-b border-cyan-200/12 px-3 pt-3">
        <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
          {preset.browserTabs.map((tab) => (
            <span
              key={tab}
              className={tab === preset.activeTab ? "rounded-t-md border border-cyan-200/35 bg-cyan-300/16 px-2 py-1 text-cyan-50" : "rounded-t-md border border-cyan-200/12 bg-white/[0.04] px-2 py-1 text-cyan-100/65"}
            >
              {tab}
            </span>
          ))}
        </div>
      </div>
      <div className="relative p-3">
        <div className="workbench-scan pointer-events-none absolute left-3 right-3 top-3 h-12 rounded-xl bg-gradient-to-b from-cyan-300/20 to-transparent" />
        <div className="rounded-xl border border-cyan-100/20 bg-cyan-50 px-3 py-2 font-mono text-xs leading-5 text-slate-950">
          {preset.command}
        </div>
        <div className="mt-3 grid gap-2 rounded-xl border border-cyan-200/12 bg-black/24 p-3 text-xs md:grid-cols-3">
          {["요청 분석", "자료 접근", "중간 산출"].map((label, index) => (
            <div key={label} className="workbench-float rounded-lg border border-cyan-200/12 bg-white/[0.05] px-3 py-2" style={{ animationDelay: `${index * 0.22}s` }}>
              <div className="font-bold text-cyan-100">{label}</div>
              <div className="mt-1 text-cyan-50/70">{index === 0 ? "입력 조건 해석" : index === 1 ? "소스별 후보 수집" : "표·근거 생성"}</div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.75)]" style={{ width: `${72 + index * 8}%` }} />
              </div>
            </div>
          ))}
        </div>
        <TerminalConsole lines={preset.terminalLines} />
      </div>
    </div>
  );
}

function TerminalConsole({ lines }: { lines: string[] }) {
  return (
    <div className="mt-3 rounded-xl border border-emerald-300/18 bg-black/55 p-3 font-mono text-[11px] leading-5 text-emerald-100">
      {lines.map((line, index) => (
        <div key={`${line}-${index}`} className={index === lines.length - 1 ? "text-cyan-100" : "text-emerald-100/75"}>
          <span className="text-fuchsia-200">$</span> {line}{index === lines.length - 1 && <span className="workbench-blink ml-1 inline-block h-3 w-1.5 bg-cyan-200 align-[-2px]" />}
        </div>
      ))}
    </div>
  );
}

function SourceGrid({ cards }: { cards: WorkbenchPreset["sourceCards"] }) {
  return (
    <div className="mt-3 grid gap-2 md:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="rounded-xl border border-cyan-200/12 bg-white/[0.05] px-3 py-2 text-xs">
          <div className="font-bold text-cyan-100/72">{card.label}</div>
          <div className="mt-1 text-lg font-black text-cyan-50">{card.value}</div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.8)]" style={{ width: card.progress }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function StreamGrid({ items }: { items: WorkbenchPreset["stream"] }) {
  return (
    <div className="mt-3 grid gap-2 rounded-2xl border border-cyan-200/14 bg-black/24 p-3 text-xs md:grid-cols-3">
      {items.map((item) => (
        <div key={item.title} className="rounded-xl border border-cyan-200/14 bg-white/[0.05] p-2">
          <div className="flex items-center gap-2 font-bold text-cyan-100">
            <FileText className="h-4 w-4" /> {item.title}
          </div>
          <div className="mt-1 font-mono text-[11px] text-cyan-50/70">{item.file}</div>
          <div className="mt-2 h-1.5 rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-fuchsia-300" style={{ width: item.progress }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function EvidencePanel({ items, stepId, preset }: { items: Array<{ label: string; value: string }>; stepId: string; preset: WorkbenchPreset }) {
  return (
    <aside className="rounded-2xl border border-fuchsia-100/20 bg-black/34 p-3 text-xs">
      <div className="mb-3 flex items-center gap-2 font-black text-fuchsia-100">
        <Database className="h-4 w-4" />
        근거·산출 패널
      </div>
      <Info label="근거원장" value={`ledger-${stepId}`} />
      {items.map((item) => (
        <Info key={item.label} label={item.label} value={item.value} />
      ))}
      <div className="mt-3 rounded-2xl border border-cyan-200/16 bg-slate-950/70 p-3">
        <div className="mb-2 flex items-center gap-2 font-bold text-cyan-100"><Table2 className="h-4 w-4" /> 산출 큐</div>
        {preset.stream.map((item) => (
          <div key={item.file} className="mb-2 rounded-lg border border-cyan-200/10 bg-white/[0.04] px-2 py-1.5 text-[11px]">
            <div className="truncate font-mono text-cyan-50/80">{item.file}</div>
          </div>
        ))}
      </div>
    </aside>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="mb-2 rounded-xl border border-fuchsia-100/14 bg-white/[0.05] px-2 py-2">
      <div className="text-[10px] font-bold text-fuchsia-100/55">{label}</div>
      <div className="mt-1 font-semibold text-fuchsia-50">{value}</div>
    </div>
  );
}

function Reflection({ answer, scene }: { answer: string; scene: OpenKitchenScene }) {
  return (
    <div className="mt-4 rounded-2xl border border-emerald-300/80 bg-emerald-100 px-4 py-3 text-xs text-emerald-950">
      <b>사용자 의도 반영 완료</b>
      <p className="mt-2">{answer}</p>
      <ul className="mt-2 grid gap-1">
        <li>조건 반영</li>
        <li>표와 근거원장 갱신</li>
        <li>{nextAfter(scene)}</li>
      </ul>
    </div>
  );
}

function FlowStrip({ waitingForAnswer, hasAnswer }: { waitingForAnswer: boolean; hasAnswer: boolean }) {
  return (
    <div className="mt-4 rounded-2xl border border-fuchsia-100/20 bg-fuchsia-300/10 px-4 py-3 text-xs text-fuchsia-50">
      <div className="flex flex-wrap items-center gap-2 font-semibold">
        자료 접근 <ArrowRight className="h-3.5 w-3.5" /> 중간 산출 <ArrowRight className="h-3.5 w-3.5" /> 사용자 기준 반영 <ArrowRight className="h-3.5 w-3.5" /> 다음 소작업
      </div>
      <p className="mt-2 text-fuchsia-50/72">
        {hasAnswer ? "사용자 기준이 반영되어 다음 산출물로 이동합니다." : waitingForAnswer ? "하단 입력창의 판단을 기다리고 있습니다." : "소작업 유형에 맞는 작업실 로직으로 자료를 처리하고 있습니다."}
      </p>
    </div>
  );
}

function Table({ title, columns, rows }: OutputTable) {
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-cyan-200/16 bg-white/[0.05] text-xs">
      <div className="flex items-center gap-2 border-b border-cyan-200/12 px-3 py-2 font-black text-white">
        <Table2 className="h-4 w-4" /> {title}
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead>
            <tr className="bg-cyan-300/8 text-cyan-100/70">
              {columns.map((column) => (
                <th key={column} className="px-3 py-2 text-left">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-t border-cyan-200/10">
                {row.map((cell, cellIndex) => (
                  <td key={`${rowIndex}-${cellIndex}`} className="px-3 py-2 text-cyan-50/86">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function buildWorkbenchPreset(
  step: OpenKitchenStep,
  scene: OpenKitchenScene,
  hasAnswer: boolean,
  waitingForAnswer: boolean,
): WorkbenchPreset {
  if (scene === "calculate") {
    return {
      scene,
      headline: "점수 계산 · 후보 랭킹 · 검증",
      activeTab: "Scoring Matrix",
      url: "kenheelogic://gap-score/candidate-ranking",
      command: "priorityScore = policySignal × 0.25 + procurement × 0.20 + claimNonCollision × 0.25 + koreaGap × 0.15",
      browserTabs: ["Scoring Matrix", "Claim Collision", "Korea Gap", "Evidence Ledger"],
      sourceCards: [
        { label: "정책 신호", value: hasAnswer ? "90" : "88", progress: "90%" },
        { label: "청구항 비충돌", value: hasAnswer ? "72" : "68", progress: "72%" },
        { label: "한국 적용 공백", value: hasAnswer ? "84" : "80", progress: "84%" },
        { label: "최종 점수", value: hasAnswer ? "86" : "83", progress: "86%" },
      ],
      logs: hasAnswer ? ["사용자 기준 반영", "가중치 재계산", "후보 랭킹 갱신", "근거 저장"] : waitingForAnswer ? ["점수 산출 완료", "가중치 확인", "사용자 기준 요청"] : ["입력값 정규화", "가중치 적용", "충돌도 계산", "랭킹표 생성"],
      stream: [
        { title: "점수 행렬", file: "candidate_score_matrix.csv", progress: "88%" },
        { title: "충돌도 검토", file: "claim_collision.json", progress: "76%" },
        { title: "랭킹표", file: "candidate_ranking.xlsx", progress: "82%" },
      ],
      table: {
        title: "항목별 점수표",
        columns: ["항목", "값", "가중치", "반영 점수"],
        rows: [["정책 신호", hasAnswer ? 90 : 88, "0.25", hasAnswer ? 23 : 22], ["청구항 비충돌", hasAnswer ? 72 : 68, "0.25", hasAnswer ? 18 : 17], ["최종 출원가치", hasAnswer ? 86 : 83, "1.00", hasAnswer ? 86 : 83]],
      },
      evidence: [{ label: "작업 상태", value: waitingForAnswer ? "판단 대기" : "점수 계산" }, { label: "검증 항목", value: "가중치·충돌도·공백 벡터" }, { label: "주요 산출물", value: "CSV·JSON·DOCX" }],
      statusTiles: [{ label: "현재 소작업", value: step.title }, { label: "작업 유형", value: "점수 계산" }, { label: "처리 화면", value: "행렬·랭킹" }, { label: "다음 이동", value: nextAfter(scene) }],
      agentSteps: [{ label: "입력값 정규화", detail: "후보 속성과 근거값을 점수 행렬로 변환" }, { label: "가중치 적용", detail: "정책·공백·충돌도 가중치 반영" }, { label: "랭킹 생성", detail: "후보 순위와 검증 필요 항목 정렬" }, { label: "근거 저장", detail: "계산값과 판단 기준을 원장에 연결" }],
      terminalLines: ["load candidate_score_matrix.csv", "normalize vectors --policy --gap --collision", "compute priorityScore", "write ranking snapshot"],
    };
  }

  if (scene === "draft") {
    return {
      scene,
      headline: "명세서 초안 · 청구항 구조 · RQI",
      activeTab: "Specification Draft",
      url: "kenheelogic://specification-generator/claim-tree",
      command: "extract technical problem → map solution means → build claim tree → run RQI pre-check",
      browserTabs: ["Specification Draft", "Claim Tree", "RQI", "Symbol Table"],
      sourceCards: [
        { label: "기술문제", value: "추출", progress: "82%" },
        { label: "해결수단", value: "정렬", progress: "78%" },
        { label: "청구항 트리", value: hasAnswer ? "보강" : "초안", progress: "72%" },
        { label: "RQI", value: "검토", progress: "66%" },
      ],
      logs: hasAnswer ? ["사용자 권리범위 기준 반영", "독립항 범위 조정", "종속항 보강", "RQI 검증 준비"] : waitingForAnswer ? ["청구항 초안 생성", "권리범위 판단 필요", "사용자 기준 요청"] : ["기술문제 추출", "구성요소 정렬", "청구항 초안 생성", "RQI 사전검토"],
      stream: [
        { title: "청구항 트리", file: "claim_tree.json", progress: "75%" },
        { title: "전역 심볼", file: "symbol_table.json", progress: "70%" },
        { title: "명세서 초안", file: "spec_draft.docx", progress: "64%" },
      ],
      table: {
        title: "명세서 구조화 초안",
        columns: ["필드", "내용", "상태"],
        rows: [["기술문제", "착륙 순서·슬롯 배정 책임 기록 불안정", "작성"], ["독립항", hasAnswer ? "넓은 시스템 권리범위 유지" : "시스템 청구항 초안", hasAnswer ? "반영" : "초안"], ["종속항", "검증 조건·책임기록 조건", "보강"]],
      },
      evidence: [{ label: "작업 상태", value: waitingForAnswer ? "판단 대기" : "초안 구성" }, { label: "검증 항목", value: "명확성·뒷받침·RQI" }, { label: "주요 산출물", value: "DOCX·JSON" }],
      statusTiles: [{ label: "현재 소작업", value: step.title }, { label: "작업 유형", value: "명세서 생성" }, { label: "처리 화면", value: "초안·청구항" }, { label: "다음 이동", value: nextAfter(scene) }],
      agentSteps: [{ label: "문제 추출", detail: "발명의 기술문제와 효과 분리" }, { label: "구성요소 정렬", detail: "모듈·장치·방법 요소를 청구항 후보로 변환" }, { label: "청구항 트리", detail: "독립항과 종속항의 관계 구성" }, { label: "RQI 검토", detail: "등록가능성 품질지수 사전 점검" }],
      terminalLines: ["parse invention disclosure", "map problem-solution-elements", "generate claim tree", "run rqi precheck"],
    };
  }

  if (scene === "package") {
    return {
      scene,
      headline: "비기밀 제안서 · 수요처 후보 · 거래자료",
      activeTab: "Deal Package",
      url: "kenheelogic://technology-transfer/non-confidential-brief",
      command: "split confidential elements → build one-page brief → map buyer candidates → package outputs",
      browserTabs: ["Deal Package", "Buyer Targets", "NDA Split", "Downloads"],
      sourceCards: [
        { label: "비기밀 요약", value: "작성", progress: "86%" },
        { label: "수요처 후보", value: "10곳", progress: "74%" },
        { label: "보호정보", value: "분리", progress: "69%" },
        { label: "산출물", value: "DOCX", progress: "80%" },
      ],
      logs: hasAnswer ? ["공개 범위 기준 반영", "제안서 구조 조정", "수요처 후보 갱신", "전송 전 검증"] : waitingForAnswer ? ["공개 범위 분류", "외부 공개 판단 필요", "사용자 기준 요청"] : ["공개 가능 정보 분리", "수요처 후보 정리", "비기밀 제안서 구성", "산출물 묶기"],
      stream: [
        { title: "비기밀 제안서", file: "non_confidential_one_pager.docx", progress: "82%" },
        { title: "수요처 후보", file: "buyer_targets.csv", progress: "72%" },
        { title: "거래자료 묶음", file: "deal_package.zip", progress: "65%" },
      ],
      table: {
        title: "기술거래 패키지",
        columns: ["산출물", "형식", "상태"],
        rows: [["비기밀 1페이지 제안서", "DOCX", hasAnswer ? "구조 갱신" : "준비"], ["수요처 후보표", "CSV", "준비"], ["근거원장 요약", "JSON", hasAnswer ? "판단 기준 저장" : "대기"]],
      },
      evidence: [{ label: "작업 상태", value: waitingForAnswer ? "판단 대기" : "패키지 구성" }, { label: "검증 항목", value: "공개범위·NDA·수요처" }, { label: "주요 산출물", value: "DOCX·CSV·ZIP" }],
      statusTiles: [{ label: "현재 소작업", value: step.title }, { label: "작업 유형", value: "거래자료" }, { label: "처리 화면", value: "제안서·수요처" }, { label: "다음 이동", value: nextAfter(scene) }],
      agentSteps: [{ label: "공개범위 분리", detail: "보호 정보와 공개 가능 효과를 분리" }, { label: "수요처 매핑", detail: "적용시장과 후보 기관 연결" }, { label: "제안서 구성", detail: "비기밀 1페이지 구조 생성" }, { label: "산출물 묶기", detail: "DOCX·CSV·ZIP 패키지 준비" }],
      terminalLines: ["split confidential claims", "map buyer candidates", "compose non-confidential one-pager", "package transfer artifacts"],
    };
  }

  return {
    scene,
    headline: "자료 검색 · 후보 정렬 · 근거 생성",
    activeTab: step.id.includes("kipris") ? "KIPRIS" : step.id.includes("uspto") ? "USPTO" : step.id.includes("espacenet") ? "Espacenet" : "Google Patents",
    url: step.id.includes("kipris") ? "https://www.kipris.or.kr/search/patent" : step.id.includes("uspto") ? "https://ppubs.uspto.gov/pubwebapp/" : step.id.includes("espacenet") ? "https://worldwide.espacenet.com/patent/search" : "https://patents.google.com/advanced",
    command: hasAnswer
      ? '("도심항공교통" OR "UAM") AND ("착륙 순서" OR "슬롯 배정") -game -toy'
      : '("urban air mobility" OR "UAM" OR "vertiport") AND ("landing sequence" OR "slot allocation")',
    browserTabs: ["KIPRIS", "Google Patents", "USPTO", "Espacenet", "J-PlatPat"],
    sourceCards: [
      { label: "KIPRIS", value: hasAnswer ? "우선 정렬" : "18건 수집", progress: "72%" },
      { label: "Google Patents", value: hasAnswer ? "보조 근거" : "42건 수집", progress: "78%" },
      { label: "USPTO", value: "15건 검토", progress: "65%" },
      { label: "Espacenet", value: "패밀리 확인", progress: "70%" },
    ],
    logs: hasAnswer ? ["사용자 판단 수신", "검색 조건 재정렬", "후보 표 갱신", "근거원장 저장"] : waitingForAnswer ? ["자료 정리 완료", "중복 후보 제거", "사용자 판단 요청"] : ["검색식 생성", "자료 소스 연결", "문헌 후보 수집", "문헌 표 생성"],
    stream: [
      { title: "검색 결과 수집", file: "patent_search_result.json", progress: "82%" },
      { title: "중복 문헌 제거", file: "family_normalized.csv", progress: "76%" },
      { title: "근거문장 추출", file: "evidence_anchor.json", progress: "68%" },
    ],
    table: {
      title: "문헌 후보 표",
      columns: ["문헌번호", "출원인", "국가", "관련도", "처리 방향"],
      rows: hasAnswer
        ? [["KR20230098765A", "한국항공기술원", "KR", 94, "우선 검토"], ["US20240123456A1", "Aero Mobility Inc.", "US", 86, "보조 근거"], ["JP2022123456A", "SkyRoute Systems", "JP", 72, "후순위"]]
        : [["US20240123456A1", "Aero Mobility Inc.", "US", 91, "대표 후보"], ["KR20230098765A", "한국항공기술원", "KR", 88, "대표 후보"], ["EP4219081A1", "Urban Air Grid", "EP", 81, "보조 후보"]],
    },
    evidence: [{ label: "작업 상태", value: waitingForAnswer ? "판단 대기" : "문헌 검색" }, { label: "검증 항목", value: "출처·중복·청구항 충돌" }, { label: "주요 산출물", value: "표·DOCX·JSON" }],
    statusTiles: [{ label: "현재 소작업", value: step.title }, { label: "작업 유형", value: "문헌 검색" }, { label: "처리 화면", value: "검색·정렬·표" }, { label: "다음 이동", value: nextAfter(scene) }],
    agentSteps: [{ label: "검색식 생성", detail: "입력 조건을 특허 검색식으로 변환" }, { label: "소스 접속", detail: "KIPRIS·Google Patents·USPTO 후보 수집" }, { label: "문헌 정규화", detail: "패밀리·중복·청구항 충돌 후보 정리" }, { label: "근거 생성", detail: "후보 표와 근거원장에 연결" }],
    terminalLines: ["open patents.google.com/advanced", "submit query expression", "collect candidate documents", "normalize patent family", "write evidence ledger"],
  };
}

function sceneLabel(scene: OpenKitchenScene) {
  return {
    search: "문헌 검색",
    calculate: "점수 계산",
    draft: "초안 구성",
    package: "거래자료 구성",
  }[scene];
}

function nextAfter(scene: OpenKitchenScene) {
  return {
    search: "다음 문헌 정렬 소작업",
    calculate: "후보 랭킹 갱신",
    draft: "RQI 검증",
    package: "외부 전달 전 검증",
  }[scene];
}

function inferOpenKitchenScene(step: OpenKitchenStep): OpenKitchenScene {
  const text = `${step.id} ${step.title} ${step.purpose} ${step.detail}`.toLowerCase();
  const searchIds = [
    "ko-query",
    "en-query",
    "ipc-cpc",
    "kipris",
    "google-patents",
    "uspto",
    "espacenet",
    "jplatpat",
    "literature-candidates",
    "search-intent-check",
    "family-normalize",
    "representative-claim",
    "evidence-ledger",
  ];
  if (searchIds.includes(step.id)) return "search";
  if (["점수", "산출", "계산", "랭킹", "score", "rqi"].some((keyword) => text.includes(keyword))) return "calculate";
  if (["청구항", "명세서", "기술문제", "해결수단", "초안", "claim", "draft"].some((keyword) => text.includes(keyword))) return "draft";
  if (["제안서", "기술거래", "매각", "패키지", "다운로드", "비기밀"].some((keyword) => text.includes(keyword))) return "package";
  return "search";
}
