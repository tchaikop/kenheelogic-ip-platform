import {
  ArrowRight,
  Bot,
  Calculator,
  CheckCircle2,
  Database,
  FileStack,
  ListChecks,
  Search,
  ScrollText,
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

const sceneMeta: Record<
  OpenKitchenScene,
  { label: string; title: string; Icon: typeof Search; accent: string; status: string }
> = {
  search: {
    label: "Search Workbench",
    title: "검색·자료 수집 작업실",
    Icon: Search,
    accent: "from-fuchsia-500/30 via-cyan-400/20 to-blue-500/20",
    status: "문헌 수집",
  },
  calculate: {
    label: "Calculation Board",
    title: "계산·점수 산출 작업실",
    Icon: Calculator,
    accent: "from-emerald-400/30 via-cyan-400/20 to-lime-300/10",
    status: "점수 계산",
  },
  draft: {
    label: "Drafting Bench",
    title: "명세서·청구항 작성 작업실",
    Icon: ScrollText,
    accent: "from-violet-500/35 via-fuchsia-400/20 to-cyan-400/10",
    status: "초안 구성",
  },
  package: {
    label: "Transaction Package",
    title: "기술거래·매각 자료 작업실",
    Icon: FileStack,
    accent: "from-amber-400/35 via-orange-500/20 to-cyan-400/10",
    status: "거래자료 구성",
  },
};

export function OpenKitchenModal({
  open,
  step,
  answer,
  waitingForAnswer = false,
  onClose,
}: OpenKitchenModalProps) {
  if (!open || !step) return null;

  const scene = inferOpenKitchenScene(step);
  const meta = sceneMeta[scene];
  const Icon = meta.Icon;
  const hasAnswer = Boolean(answer);

  return (
    <div className="fixed inset-0 z-[70] pointer-events-none" data-interactive-zone="open-kitchen">
      <div
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(217,70,239,0.22),rgba(15,23,42,0.18)_42%,rgba(2,6,23,0.48)_100%)]"
        aria-hidden="true"
      />
      <section
        data-open-kitchen-step-id={step.id}
        data-open-kitchen-scene={scene}
        className="pointer-events-auto fixed bottom-5 left-1/2 max-h-[84vh] w-[min(1160px,calc(100vw-1.5rem))] -translate-x-1/2 overflow-y-auto rounded-[28px] border-2 border-fuchsia-300/80 bg-[#160022] text-cyan-50 shadow-[0_36px_160px_rgba(88,28,135,0.8),0_0_0_1px_rgba(34,211,238,0.35),0_0_100px_rgba(217,70,239,0.42)] md:bottom-auto md:left-auto md:right-[455px] md:top-[7vh] md:translate-x-0"
      >
        <div className="sticky top-0 z-10 border-b border-fuchsia-200/25 bg-[#160022]/96 backdrop-blur">
          <div className={`rounded-t-[26px] bg-gradient-to-r ${meta.accent} px-5 py-4`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-cyan-100/50 bg-cyan-100 text-[#160022] shadow-[0_0_34px_rgba(34,211,238,0.45)]">
                  <Icon className="h-6 w-6" />
                  <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-fuchsia-300 shadow-[0_0_18px_rgba(217,70,239,0.9)]" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-fuchsia-200/40 bg-fuchsia-200/14 px-2 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-fuchsia-50">
                      OPEN KITCHEN ENGINE ROOM
                    </span>
                    <span className="rounded-full border border-emerald-300/40 bg-emerald-300/12 px-2 py-1 text-[11px] font-bold text-emerald-100">
                      {hasAnswer ? "사용자 답변 반영 중" : waitingForAnswer ? "사용자 판단 대기" : meta.status}
                    </span>
                  </div>
                  <h2 className="mt-2 text-2xl font-black text-white drop-shadow-[0_0_18px_rgba(34,211,238,0.38)]">
                    {getOpenKitchenTitle(step, scene)}
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-fuchsia-50/76">
                    지금 열린 창은 소작업 내부를 보여주는 엔진실입니다. 검색, 정리, 연산, 자기점검, 사용자 판단 반영 과정을 한 화면에서 보여줍니다.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-xl border border-fuchsia-100/40 bg-white/10 px-3 py-2 text-xs font-semibold text-fuchsia-50 transition hover:bg-white/18"
                aria-label="Close Open Kitchen workspace"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-5">
          <RobotSpeechPanel scene={scene} step={step} waitingForAnswer={waitingForAnswer} hasAnswer={hasAnswer} answer={answer} />
          <CurrentWorkSummary step={step} scene={scene} waitingForAnswer={waitingForAnswer} hasAnswer={hasAnswer} />

          <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)_260px]">
            <AgentActivityRail scene={scene} waitingForAnswer={waitingForAnswer} hasAnswer={hasAnswer} />

            <div className="min-w-0 rounded-2xl border border-fuchsia-200/25 bg-slate-950/72 p-3 shadow-[inset_0_0_42px_rgba(217,70,239,0.12)]">
              {scene === "search" && <SearchScene hasAnswer={hasAnswer} />}
              {scene === "calculate" && <CalculateScene hasAnswer={hasAnswer} />}
              {scene === "draft" && <DraftScene hasAnswer={hasAnswer} />}
              {scene === "package" && <PackageScene hasAnswer={hasAnswer} />}
            </div>

            <EvidenceOutputPanel scene={scene} step={step} hasAnswer={hasAnswer} waitingForAnswer={waitingForAnswer} />
          </div>

          {waitingForAnswer && <WaitingForAnswerCard />}
          {answer && <AnswerReflectionCard answer={answer} scene={scene} step={step} />}
          <InteractionStrip scene={scene} waitingForAnswer={waitingForAnswer} hasAnswer={hasAnswer} />
        </div>
      </section>
    </div>
  );
}

function RobotSpeechPanel({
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
  const speech = getRobotSpeech(scene, step.id, waitingForAnswer, hasAnswer, answer);

  return (
    <section className="relative overflow-hidden rounded-[24px] border border-fuchsia-200/45 bg-gradient-to-r from-white via-fuchsia-50 to-cyan-50 p-4 text-slate-950 shadow-[0_0_42px_rgba(217,70,239,0.32)]">
      <div className="absolute right-6 top-4 h-24 w-24 rounded-full bg-cyan-200/50 blur-2xl" aria-hidden="true" />
      <div className="relative flex gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] border-2 border-fuchsia-300 bg-slate-950 text-cyan-100 shadow-[0_0_28px_rgba(34,211,238,0.46)]">
          <Bot className="h-8 w-8" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-950 px-3 py-1 text-[11px] font-black tracking-[0.18em] text-cyan-100">
              AI CO-PILOT SPEAKS
            </span>
            <span className="rounded-full border border-fuchsia-300 bg-fuchsia-100 px-2 py-1 text-[11px] font-bold text-fuchsia-900">
              {waitingForAnswer ? "질문 중" : hasAnswer ? "답변 반영" : "작업 설명"}
            </span>
          </div>
          <div className="mt-3 rounded-2xl border border-slate-200 bg-white/86 px-4 py-3 shadow-sm">
            <div className="text-sm font-black text-slate-950">{speech.title}</div>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-800">{speech.body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function CurrentWorkSummary({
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
  const state = hasAnswer
    ? "사용자 답변을 작업 조건으로 반영 중"
    : waitingForAnswer
      ? "사용자 판단 대기"
      : getSceneStatus(scene);
  const decision = waitingForAnswer
    ? "판단 필요"
    : hasAnswer
      ? "판단 반영 완료"
      : getDecisionHint(scene);
  const next = hasAnswer ? getNextAfterAnswer(scene, step.id) : getNextWork(scene);

  return (
    <section className="grid gap-2 rounded-2xl border border-cyan-200/20 bg-white/[0.07] p-3 text-xs md:grid-cols-4">
      <StatusTile label="현재 작업" value={step.title} tone="cyan" />
      <StatusTile label="현재 상태" value={state} tone={waitingForAnswer ? "amber" : hasAnswer ? "emerald" : "cyan"} />
      <StatusTile label="판단 필요" value={decision} tone={waitingForAnswer ? "amber" : "slate"} />
      <StatusTile label="다음 작업" value={next} tone="emerald" />
    </section>
  );
}

function StatusTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "cyan" | "amber" | "emerald" | "slate";
}) {
  const toneClass = {
    cyan: "border-cyan-200/20 bg-cyan-300/10 text-cyan-50",
    amber: "border-amber-300/35 bg-amber-300/16 text-amber-50",
    emerald: "border-emerald-300/30 bg-emerald-300/12 text-emerald-50",
    slate: "border-slate-300/20 bg-slate-300/8 text-slate-100",
  }[tone];

  return (
    <div className={`rounded-xl border px-3 py-2 ${toneClass}`}>
      <div className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-70">{label}</div>
      <div className="mt-1 font-black leading-5">{value}</div>
    </div>
  );
}

function AgentActivityRail({
  scene,
  waitingForAnswer,
  hasAnswer,
}: {
  scene: OpenKitchenScene;
  waitingForAnswer: boolean;
  hasAnswer: boolean;
}) {
  const logs = getActivityLogs(scene, waitingForAnswer, hasAnswer);

  return (
    <aside className="rounded-2xl border border-fuchsia-100/20 bg-black/34 p-3 text-xs">
      <div className="mb-3 flex items-center gap-2 font-black text-fuchsia-100">
        <ListChecks className="h-4 w-4" />
        작업 로그
      </div>
      <div className="grid gap-2">
        {logs.map((log, index) => {
          const current = log.status === "running" || log.status === "waiting";
          return (
            <div
              key={`${log.label}-${index}`}
              className={[
                "rounded-xl border px-2 py-2",
                log.status === "done"
                  ? "border-emerald-300/25 bg-emerald-300/10 text-emerald-50"
                  : current
                    ? "border-amber-300/45 bg-amber-300/14 text-amber-50 shadow-[0_0_18px_rgba(251,191,36,0.18)]"
                    : "border-slate-500/20 bg-white/[0.04] text-slate-300",
              ].join(" ")}
            >
              <div className="flex items-center gap-2">
                <span className={current ? "h-2 w-2 rounded-full bg-amber-300 animate-pulse" : "h-2 w-2 rounded-full bg-emerald-300"} />
                <span className="font-bold">{log.label}</span>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

function WaitingForAnswerCard() {
  return (
    <div className="rounded-2xl border border-amber-300/80 bg-amber-100 px-4 py-3 text-xs text-amber-950 shadow-[0_0_30px_rgba(251,191,36,0.24)]">
      <div className="flex items-center gap-2 font-black">
        <Bot className="h-4 w-4" />
        사용자 판단 대기
      </div>
      <p className="mt-1 leading-5">
        하단 IP 작업 시작 입력창에 답변하면 현재 하위작업의 검색 조건과 산출 기준에 반영됩니다.
      </p>
      <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-amber-400/55 bg-white/55 px-2 py-1 text-[11px] font-semibold">
        AI 질문 <ArrowRight className="h-3 w-3" /> 사용자 답변 <ArrowRight className="h-3 w-3" /> 조건 반영 <ArrowRight className="h-3 w-3" /> 작업 계속
      </div>
    </div>
  );
}

function AnswerReflectionCard({
  answer,
  scene,
  step,
}: {
  answer: string;
  scene: OpenKitchenScene;
  step: OpenKitchenStep;
}) {
  const reflection = getReflectionDetails(scene, step.id);

  return (
    <div className="rounded-2xl border border-emerald-300/80 bg-emerald-100 px-4 py-3 text-xs text-emerald-950 shadow-[0_0_30px_rgba(52,211,153,0.18)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-black">사용자 의도 반영 완료</div>
        <span className="rounded-full border border-emerald-500/45 bg-white/60 px-2 py-1 text-[11px] font-semibold">
          작업 조건 갱신
        </span>
      </div>
      <div className="mt-2 rounded-xl border border-emerald-400/35 bg-white/70 px-3 py-2">
        <div className="font-bold">사용자 답변</div>
        <p className="mt-1 leading-5">{answer}</p>
      </div>
      <ReflectionSection title="반영된 조건" items={reflection.conditions} />
      <ReflectionSection title="바뀐 결과" items={reflection.results} />
      <div className="mt-3 rounded-xl border border-emerald-400/35 bg-emerald-50 px-3 py-2">
        <div className="font-bold">다음 작업</div>
        <div className="mt-1 font-semibold">{reflection.next}</div>
      </div>
      <div className="mt-3 grid gap-1.5 rounded-xl border border-emerald-400/35 bg-white/65 px-3 py-2">
        {reflection.logs.map((log, index) => (
          <div key={log} className="flex items-center gap-2 leading-5">
            <CheckCircle2 className={index < reflection.logs.length - 1 ? "h-3.5 w-3.5 text-emerald-700" : "h-3.5 w-3.5 text-cyan-700"} />
            <span>{log}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReflectionSection({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="mt-3 rounded-xl border border-emerald-400/35 bg-white/55 px-3 py-2">
      <div className="font-bold">{title}</div>
      <ul className="mt-2 grid gap-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 leading-5">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SearchScene({ hasAnswer }: { hasAnswer: boolean }) {
  return (
    <div className="grid gap-3">
      <BrowserSurface hasAnswer={hasAnswer} />
      <div className="grid gap-2 sm:grid-cols-5">
        {[
          ["KIPRIS", "국내 문헌 우선", hasAnswer ? "우선" : "18"],
          ["Google Patents", hasAnswer ? "보조 근거 정렬" : "후보 정리", hasAnswer ? "후순위" : "42"],
          ["USPTO", "후보 수집", "15"],
          ["Espacenet", "패밀리 확인", "11"],
          ["J-PlatPat", "대기", "-"],
        ].map(([source, status, count]) => (
          <div key={source} className="rounded-xl border border-cyan-200/16 bg-white/[0.06] p-2">
            <div className="text-xs font-bold text-white">{source}</div>
            <div className="mt-1 text-[11px] text-cyan-100/65">{status}</div>
            <div className="mt-2 text-lg font-black text-cyan-100">{count}</div>
          </div>
        ))}
      </div>

      <OpenKitchenTable
        title={hasAnswer ? "사용자 판단 반영 후 문헌 후보 표" : "문헌 후보 표"}
        columns={["문헌번호", "출원인", "공개일", "제목", "국가", "관련도", "처리 방향"]}
        rows={
          hasAnswer
            ? [
                ["KR20230098765A", "한국항공기술원", "2023-09-18", "도심항공교통 착륙 슬롯 배정 방법", "KR", 94, "우선 검토"],
                ["US20240123456A1", "Aero Mobility Inc.", "2024-04-11", "Vertiport landing sequence control", "US", 86, "보조 근거"],
                ["JP2022123456A", "SkyRoute Systems", "2022-12-02", "Flight corridor allocation system", "JP", 72, "후순위"],
              ]
            : [
                ["US20240123456A1", "Aero Mobility Inc.", "2024-04-11", "Vertiport landing sequence control", "US", 91, "대표 후보"],
                ["KR20230098765A", "한국항공기술원", "2023-09-18", "도심항공교통 착륙 슬롯 배정 방법", "KR", 88, "대표 후보"],
                ["JP2022123456A", "SkyRoute Systems", "2022-12-02", "Flight corridor allocation system", "JP", 81, "보조 후보"],
              ]
        }
      />
    </div>
  );
}

function BrowserSurface({ hasAnswer }: { hasAnswer: boolean }) {
  return (
    <div className="rounded-2xl border border-cyan-200/18 bg-slate-950 p-3">
      <div className="mb-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
        {["KIPRIS", "Google Patents", "USPTO", "Espacenet", "J-PlatPat"].map((tab, index) => (
          <span
            key={tab}
            className={[
              "rounded-t-md border px-2 py-1",
              index === 1
                ? "border-cyan-200/35 bg-cyan-300/16 text-cyan-50"
                : "border-cyan-200/12 bg-white/[0.04] text-cyan-100/65",
            ].join(" ")}
          >
            {tab}
          </span>
        ))}
      </div>
      <div className="rounded-xl border border-cyan-100/20 bg-cyan-50 px-3 py-2 font-mono text-xs leading-5 text-slate-950">
        {hasAnswer
          ? '("도심항공교통" OR "UAM") AND ("착륙 순서" OR "슬롯 배정") -game -toy'
          : '("urban air mobility" OR "UAM" OR "vertiport") AND ("landing sequence" OR "slot allocation")'}
      </div>
      <div className="mt-2 grid gap-2 md:grid-cols-2">
        <MiniInfo label="검색 기준" value={hasAnswer ? "한국 적용 가능성·등록가능성 우선" : "국내외 후보 넓게 수집"} />
        <MiniInfo label="후보 압축" value={hasAnswer ? "42건 → 대표 후보 7건" : "수집 문헌 정리 중"} />
      </div>
    </div>
  );
}

function CalculateScene({ hasAnswer }: { hasAnswer: boolean }) {
  return (
    <div className="grid gap-3">
      <div className="rounded-2xl border border-emerald-200/20 bg-slate-950 p-3">
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-200/80">Scoring Formula</div>
        <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-black/45 p-3 font-mono text-xs leading-5 text-emerald-100">
{`priorityScore =
policySignalScore * 0.25
+ procurementSignalScore * 0.20
+ corporateFilingSignalScore * 0.15
+ claimNonCollisionScore * 0.25
+ koreaGapScore * 0.15`}
        </pre>
      </div>

      <OpenKitchenTable
        title="항목별 점수표"
        columns={["항목", "값", "가중치", "반영 점수"]}
        rows={[
          ["정책 신호 점수", hasAnswer ? 90 : 88, "0.25", hasAnswer ? 23 : 22],
          ["공공발주 신호 점수", 90, "0.20", 18],
          ["기업출원 신호 점수", 93, "0.15", 14],
          ["청구항 비충돌 점수", hasAnswer ? 72 : 68, "0.25", hasAnswer ? 18 : 17],
          ["한국 적용 공백 점수", hasAnswer ? 84 : 80, "0.15", hasAnswer ? 13 : 12],
          ["최종 출원가치 점수", hasAnswer ? 86 : 83, "1.00", hasAnswer ? 86 : 83],
        ]}
      />

      <div className="grid gap-2 sm:grid-cols-5">
        <Metric label="priorityScore" value={hasAnswer ? "86" : "83"} />
        <Metric label="claimCollisionRisk" value={hasAnswer ? "28" : "32"} />
        <Metric label="koreaGap" value={hasAnswer ? "84" : "80"} />
        <Metric label="candidatePool" value="137" />
        <Metric label="currentRange" value={hasAnswer ? "7 / 137" : "10 / 137"} />
      </div>
    </div>
  );
}

function DraftScene({ hasAnswer }: { hasAnswer: boolean }) {
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-2">
        <Info label="기술문제" value="버티포트 도착 수요가 급증할 때 착륙 순서와 슬롯 배정 책임을 일관되게 기록하기 어렵습니다." />
        <Info label="해결수단" value="운항 조건, 가용 슬롯, 충돌 위험도를 결합해 착륙 순서를 조정하는 제어 모듈을 구성합니다." />
        <InfoList label="핵심 구성요소" values={["슬롯 배정 모듈", "운항 조건 수집부", "충돌 위험도 계산부", "책임기록 저장부"]} />
        <InfoList label="청구항 방향" values={hasAnswer ? ["독립항은 넓게 유지", "종속항에 검증 조건 추가", "등록가능성 보강 항목 4개 분리"] : ["시스템 독립항 우선", "운항 조건과 책임기록을 종속항으로 보강", "실시예는 UAM 착륙 슬롯 중심"]} />
      </div>
      <OpenKitchenTable
        title="명세서 구조화 초안"
        columns={["필드", "내용", "상태"]}
        rows={[
          ["기술문제", "착륙 순서·슬롯 배정 책임 기록 불안정", "작성"],
          ["해결수단", "운항 조건 기반 슬롯 재정렬", "작성"],
          ["독립항", hasAnswer ? "넓은 시스템 권리범위 유지" : "시스템 청구항 초안", hasAnswer ? "사용자 의도 반영" : "초안"],
          ["종속항", hasAnswer ? "검증 조건·책임기록 조건 보강" : "보강 대기", hasAnswer ? "보강" : "대기"],
        ]}
      />
    </div>
  );
}

function PackageScene({ hasAnswer }: { hasAnswer: boolean }) {
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-2">
        <Info label="비기밀 요약" value="착륙 슬롯 혼잡 상황에서 운항 조건과 책임 기록을 함께 관리하는 UAM 운영 지원 기술입니다." />
        <Info label="적용시장" value="버티포트 운영, 지자체 실증사업, 항공교통관리 플랫폼, 공공 조달형 안전관리 시스템" />
        <InfoList label="수요처 후보" values={["UAM 실증 지자체", "항공교통관리 플랫폼 기업", "버티포트 운영사", "공공 안전관리 기관"]} />
        <InfoList label="공개 범위" values={hasAnswer ? ["비기밀 효과 중심 공개", "적용시장과 협업 가능성 강조", "핵심 구성은 보호 정보로 분리"] : ["공개 가능 정보 분류", "보호 정보 분리", "외부 제안서 문구 검토"]} />
      </div>
      <OpenKitchenTable
        title="기술거래 패키지"
        columns={["산출물", "형식", "상태"]}
        rows={[
          ["비기밀 1페이지 제안서", "DOCX", hasAnswer ? "구조 갱신" : "준비"],
          ["수요처 후보표", "CSV", "준비"],
          ["근거원장 요약", "JSON", hasAnswer ? "판단 기준 저장" : "대기"],
          ["외부 전달용 요약", "PDF", hasAnswer ? "검증 대기" : "준비"],
        ]}
      />
    </div>
  );
}

function EvidenceOutputPanel({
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
      <div className="grid gap-2">
        <MiniInfo label="근거원장" value={`ledger-${step.id}`} />
        <MiniInfo label="데이터 기준" value="2026-05-31" />
        <MiniInfo label="작업 상태" value={hasAnswer ? "사용자 기준 저장" : waitingForAnswer ? "판단 대기" : sceneMeta[scene].status} />
        <MiniInfo label="주요 산출물" value={scene === "draft" ? "DOCX 명세서 초안" : scene === "package" ? "DOCX·PDF·JSON" : "표·JSON·DOCX"} />
      </div>
    </aside>
  );
}

function InteractionStrip({
  scene,
  waitingForAnswer,
  hasAnswer,
}: {
  scene: OpenKitchenScene;
  waitingForAnswer: boolean;
  hasAnswer: boolean;
}) {
  const message = hasAnswer
    ? getNextAfterAnswer(scene, "")
    : waitingForAnswer
      ? "하단 입력창의 답변을 기다리는 중입니다. 답변 후 현재 작업 조건이 갱신됩니다."
      : "작업 로그와 근거 패널을 확인한 뒤 필요한 지점에서 AI가 질문합니다.";

  return (
    <div className="rounded-2xl border border-fuchsia-100/20 bg-fuchsia-300/10 px-4 py-3 text-xs text-fuchsia-50">
      <div className="flex flex-wrap items-center gap-2 font-semibold">
        <Bot className="h-4 w-4" />
        <span>협업 흐름</span>
        <ArrowRight className="h-3.5 w-3.5" />
        <span>AI 작업</span>
        <ArrowRight className="h-3.5 w-3.5" />
        <span>사용자 판단</span>
        <ArrowRight className="h-3.5 w-3.5" />
        <span>조건 반영</span>
        <ArrowRight className="h-3.5 w-3.5" />
        <span>다음 작업</span>
      </div>
      <p className="mt-2 leading-5 text-fuchsia-50/75">{message}</p>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-cyan-100/15 bg-white/[0.05] px-3 py-2 text-xs">
      <div className="font-bold text-cyan-100/70">{label}</div>
      <div className="mt-1 leading-5 text-cyan-50/90">{value}</div>
    </div>
  );
}

function MiniInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-fuchsia-100/14 bg-white/[0.05] px-2 py-2">
      <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-fuchsia-100/55">{label}</div>
      <div className="mt-1 text-xs font-semibold leading-5 text-fuchsia-50">{value}</div>
    </div>
  );
}

function InfoList({ label, values }: { label: string; values: string[] }) {
  return (
    <div className="rounded-xl border border-cyan-100/15 bg-white/[0.05] px-3 py-2 text-xs">
      <div className="font-bold text-cyan-100/70">{label}</div>
      <ul className="mt-2 grid gap-1.5">
        {values.map((value) => (
          <li key={value} className="flex gap-2 leading-5 text-cyan-50/88">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-200" />
            <span>{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-emerald-200/16 bg-white/[0.06] p-2 text-xs">
      <div className="text-[11px] font-bold text-emerald-100/72">{label}</div>
      <div className="mt-2 text-xl font-black text-emerald-100">{value}</div>
    </div>
  );
}

function OpenKitchenTable({ title, columns, rows }: OutputTable) {
  return (
    <div className="overflow-hidden rounded-2xl border border-cyan-200/16 bg-white/[0.05] text-xs">
      <div className="border-b border-cyan-200/12 px-3 py-2 font-black text-white">{title}</div>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse">
          <thead>
            <tr className="bg-cyan-300/8 text-cyan-100/70">
              {columns.map((column) => (
                <th key={column} className="whitespace-nowrap px-3 py-2 text-left font-bold">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={`${title}-${rowIndex}`} className={rowIndex === 0 ? "bg-cyan-300/10" : "border-t border-cyan-200/10"}>
                {row.map((cell, cellIndex) => (
                  <td key={`${title}-${rowIndex}-${cellIndex}`} className="whitespace-nowrap px-3 py-2 text-cyan-50/86">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function getRobotSpeech(
  scene: OpenKitchenScene,
  stepId: string,
  waitingForAnswer: boolean,
  hasAnswer: boolean,
  answer?: string,
) {
  if (waitingForAnswer) {
    return {
      title: "사용자 판단이 필요한 지점입니다.",
      body:
        scene === "search"
          ? "후보를 넓게 잡으면 탐색 범위는 커지지만 등록가능성 판단이 흐려질 수 있습니다.\n국내 적용 가능성과 등록가능성을 우선해 검색 범위를 좁힐까요?"
          : scene === "draft"
            ? "독립항을 넓게 잡으면 권리범위는 커지지만 거절 위험이 함께 올라갈 수 있습니다.\n권리범위와 등록가능성 중 어느 쪽을 우선할지 알려주세요."
            : scene === "package"
              ? "외부 제안서에는 너무 많은 기술 구성을 공개하면 권리화 전 노출 위험이 생깁니다.\n비기밀 효과 중심으로 공개할지, 적용시장까지 강조할지 정해주세요."
              : "후보 우선순위 기준을 조정할 수 있습니다.\n어떤 점수 항목을 더 강하게 반영할지 알려주세요.",
    };
  }

  if (hasAnswer) {
    return {
      title: "사용자 답변을 작업 조건으로 반영했습니다.",
      body: `답변: ${answer}\n이제 이 기준을 적용해 표, 로그, 근거원장, 다음 산출물의 우선순위를 갱신합니다.`,
    };
  }

  return {
    title: "AI가 소작업 내부를 열어 처리 중입니다.",
    body:
      stepId === "google-patents"
        ? "Google Patents와 KIPRIS 후보를 비교하면서 문헌 후보 표를 만들고 있습니다.\n중간 판단이 필요한 지점이 나오면 사용자에게 질문하겠습니다."
        : `현재 ${sceneMeta[scene].title}에서 자료를 정리하고 있습니다.\n검색, 계산, 초안, 거래자료 구성 과정이 블랙박스가 되지 않도록 작업 흔적을 표시합니다.`,
  };
}

function getActivityLogs(scene: OpenKitchenScene, waitingForAnswer: boolean, hasAnswer: boolean) {
  const base = {
    search: ["검색식 생성", "자료 소스 연결", "문헌 후보 수집", "사용자 판단 확인", "검색 조건 재정렬", "근거원장 갱신"],
    calculate: ["입력값 정규화", "항목별 점수 산출", "사용자 판단 확인", "가중치 반영", "후보 랭킹 갱신", "근거 저장"],
    draft: ["기술문제 구조화", "해결수단 정리", "사용자 판단 확인", "청구항 방향 조정", "종속항 보강", "RQI 검증 준비"],
    package: ["공개 범위 분류", "수요처 후보 정리", "사용자 판단 확인", "비기밀 제안서 조정", "산출물 묶기", "외부 전달 전 검증"],
  }[scene];

  const decisionIndex = base.findIndex((item) => item.includes("사용자 판단"));
  return base.map((label, index) => {
    let status: "done" | "running" | "waiting" | "pending" = "pending";
    if (hasAnswer) status = index <= decisionIndex + 2 ? "done" : index === decisionIndex + 3 ? "running" : "pending";
    else if (waitingForAnswer) status = index < decisionIndex ? "done" : index === decisionIndex ? "waiting" : "pending";
    else status = index < 2 ? "done" : index === 2 ? "running" : "pending";
    return { label, status };
  });
}

function getReflectionDetails(scene: OpenKitchenScene, stepId: string) {
  if (scene === "draft") {
    return {
      conditions: ["독립항은 넓게 유지", "등록가능성 보강은 종속항으로 분리", "검증 조건은 종속항 후단에 배치"],
      results: ["독립항 초안 범위 유지", "종속항 보강 항목 4개 생성", "RQI 검증 대상으로 이동"],
      next: "청구항 보강 → RQI 검증 준비",
      logs: ["사용자 판단 수신", "청구항 방향 조정", "종속항 보강", "RQI 검증 준비"],
    };
  }

  if (scene === "package") {
    return {
      conditions: ["비기밀 효과와 적용시장 중심 공개", "핵심 구성은 보호 정보로 분리", "외부 제안서에는 구현 상세를 노출하지 않음"],
      results: ["공개 가능 정보 / 보호 정보 분리표 갱신", "비기밀 1페이지 제안서 구조 변경", "기술거래 패키지 검증 단계로 이동"],
      next: "비기밀 제안서 생성 → 외부 전달 전 검증",
      logs: ["사용자 판단 수신", "공개 범위 재분류", "제안서 구조 갱신", "전달 전 검증 준비"],
    };
  }

  if (scene === "calculate") {
    return {
      conditions: ["국내 적용 공백 점수 우선", "청구항 비충돌 점수 재확인", "후보 랭킹 반영 전 근거원장 검증"],
      results: ["최종 출원가치 점수 보정", "대표 후보 범위 재정렬", "점수 근거 저장 준비"],
      next: "후보 랭킹표 갱신 → 근거 저장",
      logs: ["사용자 판단 수신", "점수 항목 재가중", "후보 순위 재정렬", "근거 저장 준비"],
    };
  }

  return {
    conditions: ["국내 적용 가능성 우선", "등록가능성 우선", "청구항 충돌 위험 높은 문헌 후순위", "해외 문헌은 보조 근거로 분류"],
    results: ["Google Patents 후보 42건 중 국내 적용 가능성 낮은 문헌 후순위", "KIPRIS 국내 문헌 우선 정렬", "대표 문헌 후보 7건으로 압축", "근거원장에 사용자 판단 기준 저장"],
    next: stepId === "search-intent-check" ? "대표 청구항 선출 → 근거원장 갱신" : "문헌 후보 재정렬 → 대표 문헌 선출",
    logs: ["사용자 판단 수신", "검색 조건 재정렬", "대표 문헌 후보 압축", "근거원장 갱신 준비"],
  };
}

function getSceneStatus(scene: OpenKitchenScene) {
  return {
    search: "검색식 적용 후 후보 문헌 정리 중",
    calculate: "점수 항목을 계산하고 후보 랭킹 구성 중",
    draft: "독립항 범위와 종속항 보강 구조 구성 중",
    package: "공개 가능 정보와 보호 정보 분리 중",
  }[scene];
}

function getDecisionHint(scene: OpenKitchenScene) {
  return {
    search: "검색 범위 조정 필요",
    calculate: "후보 우선순위 기준 확인",
    draft: "권리범위 우선순위 확인",
    package: "외부 공개 범위 확인",
  }[scene];
}

function getNextWork(scene: OpenKitchenScene) {
  return {
    search: "국내 적용 가능성 기준 재정렬",
    calculate: "후보 랭킹표 생성",
    draft: "RQI 검증",
    package: "1페이지 제안서 생성",
  }[scene];
}

function getNextAfterAnswer(scene: OpenKitchenScene, stepId: string) {
  return {
    search: stepId === "search-intent-check" ? "대표 청구항 선출 → 근거원장 갱신" : "문헌 후보 재정렬 → 대표 문헌 선출",
    calculate: "후보 랭킹표 갱신 → 근거 저장",
    draft: "청구항 보강 → RQI 검증 준비",
    package: "비기밀 제안서 생성 → 외부 전달 전 검증",
  }[scene];
}

function getOpenKitchenTitle(step: OpenKitchenStep, scene: OpenKitchenScene) {
  const titles: Record<string, string> = {
    "ko-query": "한국어 검색식 생성 작업실",
    "en-query": "영어 검색식 생성 작업실",
    "ipc-cpc": "IPC/CPC 후보 생성 작업실",
    kipris: "KIPRIS 검색 준비 작업실",
    "google-patents": "Google Patents 검색 작업실",
    uspto: "USPTO 검색 준비 작업실",
    espacenet: "Espacenet 검색 준비 작업실",
    jplatpat: "J-PlatPat 검색 준비 작업실",
    "literature-candidates": "문헌 후보 수집 작업실",
    "search-intent-check": "검색 범위 사용자 판단 작업실",
    "family-normalize": "특허 패밀리 정규화 작업실",
    "representative-claim": "대표 청구항 선출 작업실",
    "evidence-ledger": "근거원장 연결 작업실",
    "claim-direction": "청구항 방향 사용자 판단 작업실",
    "confidentiality-split": "공개 범위 사용자 판단 작업실",
    "one-pager": "비기밀 제안서 방향 판단 작업실",
  };

  return titles[step.id] ?? `${step.title} · ${sceneMeta[scene].title}`;
}

function inferOpenKitchenScene(step: OpenKitchenStep): OpenKitchenScene {
  const text = `${step.id} ${step.title} ${step.purpose} ${step.detail}`.toLowerCase();
  const searchIds = ["ko-query", "en-query", "ipc-cpc", "kipris", "google-patents", "uspto", "espacenet", "jplatpat", "literature-candidates", "search-intent-check", "family-normalize", "representative-claim", "evidence-ledger"];

  if (searchIds.includes(step.id)) return "search";
  if (includesAny(text, ["점수", "산출", "계산", "충돌도", "공백 벡터", "우선순위", "랭킹", "품질지수", "score", "calculate", "rqi"])) return "calculate";
  if (includesAny(text, ["청구항", "명세서", "기술문제", "해결수단", "구성요소", "초안", "보정안", "claim", "draft", "specification"])) return "draft";
  if (includesAny(text, ["제안서", "기술거래", "매각", "라이선싱", "요약서", "패키지", "다운로드", "transfer", "package", "licensing", "공개 가능", "비기밀"])) return "package";
  return "search";
}

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}
