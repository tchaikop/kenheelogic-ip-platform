import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  Database,
  FileText,
  Globe2,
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
  const hasAnswer = Boolean(answer);

  return (
    <div className="fixed inset-0 z-[120] pointer-events-auto" data-interactive-zone="open-kitchen">
      <div className="absolute inset-0 bg-slate-950/76 backdrop-blur-[4px]" aria-hidden="true" />
      <section className="absolute inset-x-4 top-[4vh] mx-auto flex max-h-[90vh] max-w-[1320px] flex-col overflow-hidden rounded-[32px] border-2 border-fuchsia-300/85 bg-[#14001f] text-cyan-50 shadow-[0_44px_180px_rgba(88,28,135,0.9),0_0_120px_rgba(217,70,239,0.55)]">
        <header className="border-b border-fuchsia-200/25 bg-gradient-to-r from-fuchsia-600/38 via-cyan-400/18 to-blue-600/22 px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-cyan-100/60 bg-cyan-100 text-[#160022] shadow-[0_0_38px_rgba(34,211,238,0.5)]">
                <Search className="h-7 w-7" />
                <span className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-fuchsia-300 shadow-[0_0_20px_rgba(217,70,239,0.95)]" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-fuchsia-100/40 bg-fuchsia-200/14 px-3 py-1 text-[11px] font-black uppercase tracking-[0.22em] text-fuchsia-50">
                    OPEN KITCHEN · LIVE AI WORKBENCH
                  </span>
                  <span className="rounded-full border border-cyan-200/40 bg-cyan-200/12 px-2.5 py-1 text-xs font-bold text-cyan-50">
                    문헌 검색 · 표 생성 · 근거 정렬
                  </span>
                  <span className="rounded-full border border-emerald-300/40 bg-emerald-300/12 px-2.5 py-1 text-xs font-bold text-emerald-100">
                    {hasAnswer ? "답변 기준 반영" : waitingForAnswer ? "사용자 판단 확인" : "AI 작업 진행"}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-black text-white">{getOpenKitchenTitle(step, scene)}</h2>
                <p className="mt-1 text-sm leading-6 text-fuchsia-50/78">
                  검색 화면, 수집 로그, 후보 표, 근거원장, AI 질문이 함께 움직이며 결과가 만들어지는 과정을 보여줍니다.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-fuchsia-100/40 bg-white/10 px-3 py-2 text-xs font-semibold text-fuchsia-50 transition hover:bg-white/18"
              aria-label="Close Open Kitchen workspace"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="overflow-y-auto p-5">
          <RobotSpeech scene={scene} step={step} waitingForAnswer={waitingForAnswer} hasAnswer={hasAnswer} answer={answer} />

          <div className="mt-4 grid gap-4 lg:grid-cols-[245px_minmax(0,1fr)_285px]">
            <LiveActivityRail scene={scene} waitingForAnswer={waitingForAnswer} hasAnswer={hasAnswer} />

            <main className="min-w-0 rounded-2xl border border-fuchsia-200/25 bg-slate-950/76 p-4 shadow-[inset_0_0_50px_rgba(217,70,239,0.12)]">
              <WorkStatus step={step} scene={scene} waitingForAnswer={waitingForAnswer} hasAnswer={hasAnswer} />
              <div className="mt-4">
                {scene === "search" && <SearchWorkbench hasAnswer={hasAnswer} />}
                {scene === "calculate" && <CalculateWorkbench hasAnswer={hasAnswer} />}
                {scene === "draft" && <DraftWorkbench hasAnswer={hasAnswer} />}
                {scene === "package" && <PackageWorkbench hasAnswer={hasAnswer} />}
              </div>
            </main>

            <EvidencePanel scene={scene} step={step} hasAnswer={hasAnswer} waitingForAnswer={waitingForAnswer} />
          </div>

          {waitingForAnswer && <WaitingCard />}
          {answer && <Reflection answer={answer} scene={scene} />}
          <FlowStrip waitingForAnswer={waitingForAnswer} hasAnswer={hasAnswer} />
        </div>
      </section>
    </div>
  );
}

function RobotSpeech({
  scene,
  step,
  waitingForAnswer,
  hasAnswer,
  answer,
}: {
  scene: OpenKitchenScene;
  step: OpenKitchenStep;
  waitingForAnswer: boolean;
  hasAnswer: boolean;
  answer?: string;
}) {
  const title = waitingForAnswer
    ? "사용자 판단이 필요한 지점입니다."
    : hasAnswer
      ? "답변을 반영해 작업 기준을 바꿨습니다."
      : "AI가 현재 소작업을 처리 중입니다.";
  const body = waitingForAnswer
    ? "후보를 넓게 잡을지, 등록가능성과 국내 적용 가능성을 우선할지 확인해야 합니다. 하단 입력창에 답하면 그 기준으로 검색식과 후보 표를 다시 정렬합니다."
    : hasAnswer
      ? `답변: ${answer}\n이 기준으로 검색식, 후보 표, 근거원장, 다음 산출물의 우선순위를 갱신합니다.`
      : `${sceneLabel(scene)} 작업에서 ${step.title}을 처리하고 있습니다. 지금은 단순 결과가 아니라 검색·정렬·계산·검증의 중간 과정을 보여주는 구간입니다.`;

  return (
    <section className="rounded-[24px] border border-fuchsia-200/45 bg-gradient-to-r from-white via-fuchsia-50 to-cyan-50 p-4 text-slate-950 shadow-[0_0_42px_rgba(217,70,239,0.32)]">
      <div className="flex gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] border-2 border-fuchsia-300 bg-slate-950 text-cyan-100 shadow-[0_0_28px_rgba(34,211,238,0.46)]">
          <Bot className="h-8 w-8" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="inline-flex rounded-full bg-slate-950 px-3 py-1 text-[11px] font-black tracking-[0.18em] text-cyan-100">
            AI CO-PILOT SPEAKS
          </div>
          <div className="mt-3 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3">
            <b>{title}</b>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-800">{body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function WorkStatus({
  step,
  scene,
  waitingForAnswer,
  hasAnswer,
}: {
  step: OpenKitchenStep;
  scene: OpenKitchenScene;
  waitingForAnswer: boolean;
  hasAnswer: boolean;
}) {
  return (
    <section className="grid gap-2 rounded-2xl border border-cyan-200/20 bg-white/[0.07] p-3 text-xs md:grid-cols-4">
      <Tile label="현재 소작업" value={step.title} />
      <Tile label="작업 상태" value={hasAnswer ? "사용자 기준 반영" : waitingForAnswer ? "판단 확인" : sceneLabel(scene)} />
      <Tile label="처리 화면" value="검색·표·근거" />
      <Tile label="다음 이동" value={nextAfter(scene)} />
    </section>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-cyan-200/20 bg-cyan-300/10 px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-70">{label}</div>
      <div className="mt-1 font-black leading-5">{value}</div>
    </div>
  );
}

function LiveActivityRail({
  scene,
  waitingForAnswer,
  hasAnswer,
}: {
  scene: OpenKitchenScene;
  waitingForAnswer: boolean;
  hasAnswer: boolean;
}) {
  return (
    <aside className="rounded-2xl border border-fuchsia-100/20 bg-black/34 p-3 text-xs">
      <div className="mb-3 flex items-center gap-2 font-black text-fuchsia-100">
        <Activity className="h-4 w-4" />
        실시간 작업 로그
      </div>
      <div className="grid gap-2">
        {logs(scene, waitingForAnswer, hasAnswer).map((item, index) => (
          <div
            key={item}
            className={[
              "rounded-xl border px-2 py-2",
              index === logs(scene, waitingForAnswer, hasAnswer).length - 1
                ? "border-amber-300/35 bg-amber-300/12 text-amber-50 shadow-[0_0_18px_rgba(251,191,36,0.18)]"
                : "border-emerald-300/20 bg-emerald-300/8 text-emerald-50",
            ].join(" ")}
          >
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-cyan-300 animate-pulse" />
              <b>{item}</b>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

function SearchWorkbench({ hasAnswer }: { hasAnswer: boolean }) {
  const rows = hasAnswer
    ? [
        ["KR20230098765A", "한국항공기술원", "KR", 94, "우선 검토"],
        ["US20240123456A1", "Aero Mobility Inc.", "US", 86, "보조 근거"],
        ["JP2022123456A", "SkyRoute Systems", "JP", 72, "후순위"],
      ]
    : [
        ["US20240123456A1", "Aero Mobility Inc.", "US", 91, "대표 후보"],
        ["KR20230098765A", "한국항공기술원", "KR", 88, "대표 후보"],
        ["EP4219081A1", "Urban Air Grid", "EP", 81, "보조 후보"],
      ];

  return (
    <div className="grid gap-3">
      <div className="rounded-2xl border border-cyan-200/18 bg-slate-950 p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
            {["KIPRIS", "Google Patents", "USPTO", "Espacenet", "J-PlatPat"].map((tab, index) => (
              <span
                key={tab}
                className={index === 1 ? "rounded-t-md border border-cyan-200/35 bg-cyan-300/16 px-2 py-1 text-cyan-50" : "rounded-t-md border border-cyan-200/12 bg-white/[0.04] px-2 py-1 text-cyan-100/65"}
              >
                {tab}
              </span>
            ))}
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-300/10 px-2 py-1 text-[11px] font-bold text-emerald-100">
            <Globe2 className="h-3.5 w-3.5" /> 검색 중
          </span>
        </div>
        <div className="rounded-xl border border-cyan-100/20 bg-cyan-50 px-3 py-2 font-mono text-xs leading-5 text-slate-950">
          {hasAnswer
            ? '("도심항공교통" OR "UAM") AND ("착륙 순서" OR "슬롯 배정") -game -toy'
            : '("urban air mobility" OR "UAM" OR "vertiport") AND ("landing sequence" OR "slot allocation")'}
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-4">
          {[
            ["KIPRIS", hasAnswer ? "우선 정렬" : "18건 수집"],
            ["Google Patents", hasAnswer ? "보조 근거" : "42건 수집"],
            ["USPTO", "15건 검토"],
            ["Espacenet", "패밀리 확인"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-cyan-200/12 bg-white/[0.05] px-3 py-2">
              <div className="text-[10px] font-bold text-cyan-100/55">{label}</div>
              <div className="mt-1 font-black text-cyan-50">{value}</div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full w-2/3 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.8)]" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <Table title="문헌 후보 표" columns={["문헌번호", "출원인", "국가", "관련도", "처리 방향"]} rows={rows} />
    </div>
  );
}

function CalculateWorkbench({ hasAnswer }: { hasAnswer: boolean }) {
  return (
    <div className="grid gap-3">
      <div className="rounded-2xl border border-emerald-200/20 bg-black/30 p-3 font-mono text-xs text-emerald-100">
        priorityScore = policySignal × 0.25 + procurement × 0.20 + claimNonCollision × 0.25 + koreaGap × 0.15
      </div>
      <Table
        title="항목별 점수표"
        columns={["항목", "값", "가중치", "반영 점수"]}
        rows={[
          ["정책 신호", hasAnswer ? 90 : 88, "0.25", hasAnswer ? 23 : 22],
          ["청구항 비충돌", hasAnswer ? 72 : 68, "0.25", hasAnswer ? 18 : 17],
          ["최종 출원가치", hasAnswer ? 86 : 83, "1.00", hasAnswer ? 86 : 83],
        ]}
      />
    </div>
  );
}

function DraftWorkbench({ hasAnswer }: { hasAnswer: boolean }) {
  return (
    <Table
      title="명세서 구조화 초안"
      columns={["필드", "내용", "상태"]}
      rows={[
        ["기술문제", "착륙 순서·슬롯 배정 책임 기록 불안정", "작성"],
        ["독립항", hasAnswer ? "넓은 시스템 권리범위 유지" : "시스템 청구항 초안", hasAnswer ? "반영" : "초안"],
      ]}
    />
  );
}

function PackageWorkbench({ hasAnswer }: { hasAnswer: boolean }) {
  return (
    <Table
      title="기술거래 패키지"
      columns={["산출물", "형식", "상태"]}
      rows={[
        ["비기밀 1페이지 제안서", "DOCX", hasAnswer ? "구조 갱신" : "준비"],
        ["근거원장 요약", "JSON", hasAnswer ? "판단 기준 저장" : "대기"],
      ]}
    />
  );
}

function EvidencePanel({
  scene,
  step,
  hasAnswer,
  waitingForAnswer,
}: {
  scene: OpenKitchenScene;
  step: OpenKitchenStep;
  hasAnswer: boolean;
  waitingForAnswer: boolean;
}) {
  return (
    <aside className="rounded-2xl border border-fuchsia-100/20 bg-black/34 p-3 text-xs">
      <div className="mb-3 flex items-center gap-2 font-black text-fuchsia-100">
        <Database className="h-4 w-4" />
        근거·산출 패널
      </div>
      <Info label="근거원장" value={`ledger-${step.id}`} />
      <Info label="작업 상태" value={hasAnswer ? "사용자 기준 저장" : waitingForAnswer ? "판단 대기" : sceneLabel(scene)} />
      <Info label="주요 산출물" value="표·DOCX·JSON" />
      <Info label="검증 항목" value="출처·중복·청구항 충돌" />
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

function WaitingCard() {
  return (
    <div className="mt-4 rounded-2xl border border-amber-300/80 bg-amber-100 px-4 py-3 text-xs text-amber-950">
      <b>사용자 판단 대기</b>
      <p className="mt-1">하단 입력창에 답변하면 현재 소작업의 처리 기준에 반영됩니다.</p>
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
        <Bot className="h-4 w-4" /> AI 작업 <ArrowRight className="h-3.5 w-3.5" /> 사용자 판단 <ArrowRight className="h-3.5 w-3.5" /> 조건 반영 <ArrowRight className="h-3.5 w-3.5" /> 다음 소작업
      </div>
      <p className="mt-2 text-fuchsia-50/72">
        {hasAnswer ? "사용자 기준이 반영되어 다음 산출물로 이동합니다." : waitingForAnswer ? "사용자 답변을 기다리고 있습니다." : "AI가 내부 작업을 처리하고 있습니다."}
      </p>
    </div>
  );
}

function Table({ title, columns, rows }: OutputTable) {
  return (
    <div className="overflow-hidden rounded-2xl border border-cyan-200/16 bg-white/[0.05] text-xs">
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

function logs(scene: OpenKitchenScene, waiting: boolean, answered: boolean) {
  if (answered) return ["사용자 판단 수신", "검색 조건 재정렬", "후보 표 갱신", "근거원장 저장"];
  if (waiting) return ["자료 정리 완료", "중복 후보 제거", "사용자 판단 요청"];
  if (scene === "search") return ["검색식 생성", "KIPRIS 연결", "Google Patents 후보 수집", "문헌 표 생성"];
  if (scene === "calculate") return ["입력값 정규화", "점수 계산", "랭킹표 생성"];
  if (scene === "draft") return ["기술문제 추출", "구성요소 정렬", "청구항 초안 구성"];
  return ["공개 범위 분리", "수요처 후보 정리", "제안서 구조 생성"];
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

function getOpenKitchenTitle(step: OpenKitchenStep, scene: OpenKitchenScene) {
  return `${step.title} · ${sceneLabel(scene)} 작업실`;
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
