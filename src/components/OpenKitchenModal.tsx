import { Calculator, CheckCircle2, FileStack, Search, ScrollText, X } from "lucide-react";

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
  { label: string; title: string; Icon: typeof Search; accent: string }
> = {
  search: {
    label: "Search Workbench",
    title: "검색·자료 수집 작업실",
    Icon: Search,
    accent: "from-cyan-500/20 to-blue-500/10",
  },
  calculate: {
    label: "Calculation Board",
    title: "계산·점수 산출 작업실",
    Icon: Calculator,
    accent: "from-emerald-500/20 to-cyan-500/10",
  },
  draft: {
    label: "Drafting Bench",
    title: "명세서·청구항 작성 작업실",
    Icon: ScrollText,
    accent: "from-violet-500/20 to-cyan-500/10",
  },
  package: {
    label: "Transaction Package",
    title: "기술거래·매각 자료 작업실",
    Icon: FileStack,
    accent: "from-amber-500/20 to-cyan-500/10",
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

  return (
    <div className="fixed inset-0 z-[70] pointer-events-none" data-interactive-zone="open-kitchen">
      <div className="absolute inset-0 bg-slate-950/15" aria-hidden="true" />
      <section
        data-open-kitchen-step-id={step.id}
        data-open-kitchen-scene={scene}
        className="pointer-events-auto fixed bottom-5 left-1/2 max-h-[78vh] w-[min(900px,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-2xl border border-cyan-200/75 bg-slate-950 p-5 text-cyan-50 shadow-[0_32px_120px_rgba(8,47,73,0.68),0_0_0_1px_rgba(8,145,178,0.28),0_0_70px_rgba(34,211,238,0.3)] md:bottom-auto md:left-auto md:right-[470px] md:top-[11vh] md:translate-x-0"
      >
        <div className={`-m-5 mb-4 rounded-t-2xl bg-gradient-to-r ${meta.accent} p-5`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-200/35 bg-cyan-100 text-cyan-950 shadow-[0_0_24px_rgba(34,211,238,0.25)]">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan-100/75">
                  {meta.label}
                </div>
                <h2 className="mt-1 text-xl font-black text-white">{getOpenKitchenTitle(step, scene)}</h2>
                <p className="mt-2 text-sm leading-6 text-cyan-50/72">{step.detail}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-md border border-cyan-100/30 bg-white/10 px-2 py-1.5 text-xs font-semibold text-cyan-50 transition hover:bg-white/18"
              aria-label="Close Open Kitchen workspace"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid gap-3">
          <div className="grid gap-3 md:grid-cols-[1fr_1.15fr]">
            <Info label="작업 목적" value={step.purpose} />
            <Info label="현재 작업실" value={`${meta.title} · ${step.title}`} />
          </div>

          <CurrentWorkSummary step={step} scene={scene} waitingForAnswer={waitingForAnswer} hasAnswer={Boolean(answer)} />

          {scene === "search" && <SearchScene />}
          {scene === "calculate" && <CalculateScene />}
          {scene === "draft" && <DraftScene />}
          {scene === "package" && <PackageScene />}

          {waitingForAnswer && <WaitingForAnswerCard />}

          {answer && <AnswerReflectionCard answer={answer} scene={scene} step={step} />}

          {waitingForAnswer && (
            <div className="hidden rounded-lg border border-amber-300/75 bg-amber-100 px-3 py-2 text-xs text-amber-950 shadow-[0_0_24px_rgba(251,191,36,0.22)]">
              <div className="font-bold">사용자 의도 확인 대기</div>
              <p className="mt-1 leading-5">
                하단 IP 작업 시작 입력창에 답변하면 이 하위 작업의 처리 전략에 반영됩니다.
              </p>
            </div>
          )}

          {answer && (
            <div className="hidden rounded-lg border border-emerald-300/80 bg-emerald-100 px-3 py-2 text-xs text-emerald-950">
              <div className="font-bold">사용자 의도 반영</div>
              <p className="mt-1 leading-5">{answer}</p>
              <ul className="mt-2 grid gap-1">
                <li>국내 적용 가능성이 높은 문헌을 우선 정렬합니다.</li>
                <li>청구항 충돌 위험이 큰 문헌은 후순위 처리합니다.</li>
                <li>한국 규제·인프라 조건을 결과 정규화 기준에 반영합니다.</li>
              </ul>
            </div>
          )}

          {step.outputSummary && (
            <div className="rounded-lg border border-emerald-300/45 bg-emerald-300/10 px-3 py-2 text-xs font-medium text-emerald-100">
              {step.outputSummary}
            </div>
          )}
        </div>
      </section>
    </div>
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
    ? "사용자 답변 반영 후 조건 재정렬 중"
    : waitingForAnswer
      ? "사용자 판단 대기"
      : getSceneStatus(scene);
  const decision = waitingForAnswer
    ? "판단 필요"
    : hasAnswer
      ? "판단 반영 완료"
      : getDecisionHint(scene);
  const next = hasAnswer ? getNextAfterAnswer(scene) : getNextWork(scene);

  return (
    <section className="grid gap-2 rounded-xl border border-cyan-200/20 bg-white/[0.07] p-3 text-xs md:grid-cols-4">
      <StatusTile label="현재 작업" value={step.title} tone="cyan" />
      <StatusTile label="현재 상태" value={state} tone={waitingForAnswer ? "amber" : hasAnswer ? "emerald" : "cyan"} />
      <StatusTile label="판단 필요 여부" value={decision} tone={waitingForAnswer ? "amber" : "slate"} />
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
    <div className={`rounded-lg border px-3 py-2 ${toneClass}`}>
      <div className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-70">{label}</div>
      <div className="mt-1 font-black leading-5">{value}</div>
    </div>
  );
}

function WaitingForAnswerCard() {
  return (
    <div className="rounded-xl border border-amber-300/80 bg-amber-100 px-4 py-3 text-xs text-amber-950 shadow-[0_0_30px_rgba(251,191,36,0.24)]">
      <div className="font-black">??? ?? ??</div>
      <p className="mt-1 leading-5">
        ?? IP ?? ?? ???? ???? ?? ????? ?? ???? ?????.
      </p>
      <div className="mt-2 inline-flex rounded-full border border-amber-400/55 bg-white/55 px-2 py-1 text-[11px] font-semibold">
        ?? ?? ? ?? ?? ? ?? ?? ??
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
  const reflection = getReflectionDetails(scene, step);

  return (
    <div className="rounded-xl border border-emerald-300/80 bg-emerald-100 px-4 py-3 text-xs text-emerald-950 shadow-[0_0_30px_rgba(52,211,153,0.18)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-black">??? ?? ?? ??</div>
        <span className="rounded-full border border-emerald-500/45 bg-white/60 px-2 py-1 text-[11px] font-semibold">
          ?? ?? ??
        </span>
      </div>
      <div className="mt-2 rounded-lg border border-emerald-400/35 bg-white/70 px-3 py-2">
        <div className="font-bold">??? ??</div>
        <p className="mt-1 leading-5">{answer}</p>
      </div>
      <ReflectionSection title="??? ??" items={reflection.conditions} />
      <ReflectionSection title="?? ??" items={reflection.results} />
      <div className="mt-3 rounded-lg border border-emerald-400/35 bg-emerald-50 px-3 py-2">
        <div className="font-bold">?? ??</div>
        <div className="mt-1 font-semibold">{reflection.next}</div>
      </div>
      <div className="mt-3 grid gap-1.5 rounded-lg border border-emerald-400/35 bg-white/65 px-3 py-2">
        {["??? ?? ??", "?? ?? ???", "???? ?? ??", reflection.next].map((log, index) => (
          <div key={log} className="flex items-center gap-2 leading-5">
            <CheckCircle2 className={index < 3 ? "h-3.5 w-3.5 text-emerald-700" : "h-3.5 w-3.5 text-cyan-700"} />
            <span>{log}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
function ReflectionSection({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="mt-3 rounded-lg border border-emerald-400/35 bg-white/55 px-3 py-2">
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

function getReflectionDetails(scene: OpenKitchenScene, step: OpenKitchenStep) {
  if (scene === "draft") {
    return {
      conditions: ["???? ?? ??", "????? ??? ????? ??", "?? ??? ??? ??? ?? ??"],
      results: ["??? ?? ?? ??", "??? ?? ?? ??", "RQI ?? ??? ??"],
      next: "RQI ??",
    };
  }

  if (scene === "package") {
    return {
      conditions: ["??? ??? ???? ?? ??", "?? ??? ?? ??? ??", "?? ????? ?? ??? ???? ??"],
      results: ["?? ?? ?? / ?? ?? ??? ??", "??? 1??? ??? ?? ??", "???? ??? ?? ??? ??"],
      next: "??? ??? ??",
    };
  }

  if (scene === "calculate") {
    return {
      conditions: ["?? ???? ?? ??", "?? ?? ?? ?? ??", "??? ?? ?? ?? ?? ???"],
      results: ["?? ?? ??? ???", "?? ?? ?? ?? ??", "???? ?? ?? ??"],
      next: "?? ??? ??",
    };
  }

  return {
    conditions: ["?? ?? ??? ??", "????? ??", "??? ?? ?? ?? ?? ???", "?? ??? ?? ??? ??"],
    results: ["Google Patents ?? ? ?? ?? ??? ?? ?? ??", "KIPRIS ?? ?? ?? ??", "?? ?? ?? 7??? ??", "????? ??? ?? ?? ??"],
    next: step.id === "search-intent-check" ? "?? ??? ?? ? ???? ??" : "?? ?? ??? ??",
  };
}

function getSceneStatus(scene: OpenKitchenScene) {
  return {
    search: "??? ?? ? ?? ?? ?? ?",
    calculate: "?? ??? ??? ?? ?",
    draft: "??? ??? ??? ?? ?? ?",
    package: "?? ??? ?? ?? ?? ?",
  }[scene];
}

function getDecisionHint(scene: OpenKitchenScene) {
  return {
    search: "?? ?? ?? ??",
    calculate: "?? ???? ?? ??",
    draft: "???? ?? ??",
    package: "?? ?? ?? ??",
  }[scene];
}

function getNextWork(scene: OpenKitchenScene) {
  return {
    search: "?? ?? ?? ??",
    calculate: "?? ?? ??",
    draft: "RQI ??",
    package: "??? ??? ??",
  }[scene];
}

function getNextAfterAnswer(scene: OpenKitchenScene) {
  return {
    search: "?? ?? ??? ? ?? ??? ??",
    calculate: "?? ??? ??",
    draft: "??? ?? ? RQI ??",
    package: "???? ??? ??",
  }[scene];
}

function SearchScene() {
  return (
    <div className="grid gap-3">
      <div className="rounded-xl border border-cyan-200/18 bg-slate-900 p-3">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200/80">
          <span className="h-2 w-2 rounded-full bg-emerald-300" />
          Patent Source Browser
        </div>
        <div className="rounded-lg border border-cyan-100/20 bg-cyan-50 px-3 py-2 font-mono text-xs leading-5 text-slate-950">
          ("urban air mobility" OR "UAM" OR "vertiport") AND ("landing sequence" OR "slot allocation" OR "operation procedure")
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-5">
        {[
          ["KIPRIS", "적용 완료", "18"],
          ["Google Patents", "후보 정리", "42"],
          ["USPTO", "후보 수집", "15"],
          ["Espacenet", "패밀리 확인", "11"],
          ["J-PlatPat", "대기", "-"],
        ].map(([source, status, count]) => (
          <div key={source} className="rounded-lg border border-cyan-200/16 bg-white/[0.06] p-2">
            <div className="text-xs font-bold text-white">{source}</div>
            <div className="mt-1 text-[11px] text-cyan-100/65">{status}</div>
            <div className="mt-2 text-lg font-black text-cyan-100">{count}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <InfoList
          label="검색식 구성"
          values={[
            '한국어: ("도심항공교통" OR "UAM" OR "버티포트") AND ("착륙 순서" OR "슬롯 배정")',
            '영어: ("urban air mobility" OR "UAM" OR "vertiport") AND ("landing sequence" OR "slot allocation")',
            "제외 키워드: toy, simulation game, unrelated ground traffic",
            "IPC/CPC 후보: B64F, G08G, G05D",
          ]}
        />
        <InfoList
          label="작업 로그"
          values={[
            "검색식 생성",
            "자료 소스별 검색",
            "중복 문헌 제거",
            "대표 문헌 선출",
            "근거원장 연결",
          ]}
        />
      </div>

      <OpenKitchenTable
        title="문헌 후보 표"
        columns={["문헌번호", "출원인", "공개일", "제목", "국가", "관련도", "대표 청구항 후보"]}
        rows={[
          ["US20240123456A1", "Aero Mobility Inc.", "2024-04-11", "Vertiport landing sequence control", "US", 91, "Claim 1"],
          ["KR20230098765A", "한국항공기술원", "2023-09-18", "도심항공교통 착륙 슬롯 배정 방법", "KR", 88, "청구항 3"],
          ["JP2022123456A", "SkyRoute Systems", "2022-12-02", "Flight corridor allocation system", "JP", 81, "Claim 2"],
        ]}
      />
      <EvidencePanel sourceSnapshot="KIPRIS 18 · Google Patents 42 · USPTO 15 · Espacenet 11 · J-PlatPat pending" />
    </div>
  );
}

function CalculateScene() {
  return (
    <div className="grid gap-3">
      <div className="rounded-xl border border-emerald-200/20 bg-slate-900 p-3">
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-200/80">Scoring Formula</div>
        <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-black/45 p-3 font-mono text-xs leading-5 text-emerald-100">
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
          ["정책 신호 점수", 88, "0.25", 22],
          ["공공발주 신호 점수", 90, "0.20", 18],
          ["기업출원 신호 점수", 93, "0.15", 14],
          ["청구항 비충돌 점수", 68, "0.25", 17],
          ["한국 적용 공백 점수", 80, "0.15", 12],
          ["최종 출원가치 점수", 83, "1.00", 83],
        ]}
      />

      <div className="grid gap-2 sm:grid-cols-5">
        <Metric label="priorityScore" value="83" />
        <Metric label="claimCollisionRisk" value="32" />
        <Metric label="koreaApplicationGap" value="80" />
        <Metric label="candidatePoolTotal" value="137" />
        <Metric label="currentCandidateRange" value="10 / 137" />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <InfoList label="계산 흐름" values={["입력값 정규화", "항목별 점수 산출", "가중치 적용", "최종 순위 반영", "근거 저장"]} />
        <InfoList label="검증 포인트" values={["가중치 합계 확인", "기준일 확인", "근거원장 ID 확인", "점수모델 버전 확인"]} />
      </div>
      <EvidencePanel sourceSnapshot="score-inputs-v0.1" />
    </div>
  );
}

function DraftScene() {
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-2">
        <Info label="기술문제" value="버티포트 도착 수요가 급증할 때 착륙 순서와 슬롯 배정 책임을 일관되게 기록하기 어렵습니다." />
        <Info label="해결수단" value="운항 조건, 가용 슬롯, 충돌 위험도를 결합해 착륙 순서를 조정하는 제어 모듈을 구성합니다." />
        <InfoList label="핵심 구성요소" values={["슬롯 배정 모듈", "운항 조건 수집부", "충돌 위험도 계산부", "책임기록 저장부"]} />
        <InfoList label="대체 구성요소" values={["기상 조건 필터", "비상 우선순위 테이블", "수동 승인 게이트"]} />
        <Info label="기대효과" value="착륙 지연 감소, 운항 안전성 향상, 책임기록 추적성 확보" />
        <Info label="도면/부호 계획" value="시스템 블록도, 데이터 흐름도, 책임기록 테이블을 우선 구성합니다." />
      </div>

      <div className="rounded-xl border border-violet-200/20 bg-slate-900 p-3">
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-200/80">Claim Direction</div>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          <Info label="독립항 방향" value="시스템 청구항을 중심으로 넓은 권리범위를 잡고, 핵심 제어 모듈과 책임기록 저장 구조를 포함합니다." />
          <Info label="종속항 보강 방향" value="기상 조건, 충돌 위험도, 버티포트 가용 슬롯, 수동 승인 조건을 종속항으로 분리합니다." />
        </div>
      </div>

      <OpenKitchenTable
        title="명세서 초안 필드"
        columns={["필드", "구조화 내용", "검증 포인트"]}
        rows={[
          ["기술문제", "UAM 착륙 순서 및 슬롯 책임기록", "선행기술 한계 명확성"],
          ["해결수단", "조건 기반 슬롯 배정 모듈", "구성요소 대응성"],
          ["효과", "지연 감소와 안전성 향상", "효과-수단 연결성"],
          ["RQI", "91", "등록가능성 품질 점검"],
        ]}
      />
    </div>
  );
}

function PackageScene() {
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-2">
        <Info label="비기밀 요약" value="UAM 착륙 순서와 버티포트 슬롯 배정을 안전하게 조정하는 운항관리 기술입니다." />
        <Info label="적용시장" value="UAM 운항관리, 버티포트 운영, 공공교통 관제, 실증사업 운영 플랫폼" />
        <InfoList label="수요처 후보" values={["항공교통 플랫폼", "지자체 실증사업 조직", "버티포트 운영사", "공공 관제 솔루션 기업"]} />
        <InfoList label="다운로드 산출물" values={["Word DOCX", "PDF", "근거원장 JSON"]} />
      </div>

      <OpenKitchenTable
        title="기술거래 제안서 구조"
        columns={["구성", "내용", "상태"]}
        rows={[
          ["기술 설명", "착륙 순서 제어 및 슬롯 배정 책임기록", "정리"],
          ["시장성", "UAM 실증사업과 버티포트 운영", "정리"],
          ["라이선싱 검토", "권리범위, 공개 가능 정보, 협상 포인트", "준비"],
          ["매각 검토", "비기밀 공개 범위와 수요처 후보", "준비"],
        ]}
      />

      <div className="grid gap-3 md:grid-cols-2">
        <InfoList label="공개 가능 정보" values={["기술문제", "적용시장", "기대효과", "비기밀 구성요소"]} />
        <InfoList label="보호 정보" values={["구체 청구항 문언", "세부 알고리즘", "미공개 실시예", "협상 조건"]} />
        <InfoList label="외부 전달 전 검증" values={["민감 정보 노출 여부", "권리범위 왜곡 여부", "근거 누락 여부", "비기밀 표현 여부"]} />
        <Info label="패키지 상태" value="기술거래 요약자료, 비기밀 제안서, 라이선싱 검토자료를 연결합니다." />
      </div>
      <EvidencePanel sourceSnapshot="transfer-package-v0.1" />
    </div>
  );
}

function EvidencePanel({ sourceSnapshot }: { sourceSnapshot: string }) {
  return (
    <div className="grid gap-2 rounded-xl border border-cyan-200/14 bg-white/[0.06] p-3 md:grid-cols-4">
      <Info label="evidenceLedgerId" value="EL-UAM-2026-0017" />
      <Info label="dataSnapshotDate" value="2026-05-27" />
      <Info label="queryVersion" value="query-v0.1" />
      <Info label="sourceSnapshot" value={sourceSnapshot} />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-cyan-200/14 bg-white/[0.06] p-3">
      <div className="text-[11px] text-cyan-100/65">{label}</div>
      <div className="mt-1 text-2xl font-black text-white">{value}</div>
    </div>
  );
}

function OpenKitchenTable({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-cyan-200/16 bg-white">
      <div className="border-b border-cyan-700/10 bg-cyan-100/80 px-3 py-2 text-xs font-bold text-cyan-950">
        {title}
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              {columns.map((column) => (
                <th key={column} className="whitespace-nowrap px-3 py-2 font-semibold">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.join("-")} className="border-t border-slate-100">
                {row.map((cell, index) => (
                  <td key={`${row.join("-")}-${index}`} className="whitespace-nowrap px-3 py-2 text-slate-800">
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

function FormulaPanel({ formulas }: { formulas: FormulaBlock[] }) {
  return (
    <div className="grid gap-2">
      {formulas.map((formula) => (
        <div key={formula.title} className="rounded-lg border border-cyan-200/16 bg-white/[0.06] px-3 py-2 text-xs">
          <div className="font-bold text-cyan-100">{formula.title}</div>
          <pre className="mt-2 whitespace-pre-wrap rounded bg-black/45 px-3 py-2 text-cyan-50">{formula.expression}</pre>
          <div className="mt-2 text-cyan-50/72">{formula.result}</div>
        </div>
      ))}
    </div>
  );
}

function OutputTables({ tables }: { tables: OutputTable[] }) {
  return (
    <div className="grid gap-3">
      {tables.map((table) => (
        <OpenKitchenTable key={table.title} title={table.title} columns={table.columns} rows={table.rows} />
      ))}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-cyan-200/14 bg-white/[0.06] px-3 py-2 text-xs">
      <div className="font-bold text-cyan-100">{label}</div>
      <div className="mt-1 leading-5 text-cyan-50/72">{value}</div>
    </div>
  );
}

function InfoList({ label, values }: { label: string; values: string[] }) {
  return (
    <div className="rounded-lg border border-cyan-200/14 bg-white/[0.06] px-3 py-2 text-xs">
      <div className="font-bold text-cyan-100">{label}</div>
      <ul className="mt-2 grid gap-1 text-cyan-50/72">
        {values.map((value) => (
          <li key={value} className="flex gap-2 leading-5">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
            <span>{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function getOpenKitchenTitle(step: OpenKitchenStep, scene: OpenKitchenScene) {
  const titles: Record<string, string> = {
    "ko-query": "한국어 검색식 생성 작업실",
    "en-query": "영어 검색식 생성 작업실",
    "ipc-cpc": "IPC/CPC 후보 생성 작업실",
    kipris: "KIPRIS 검색 준비 작업실",
    "google-patents": "Google Patents 검색 작업실",
    uspto: "USPTO 검색 준비 작업실",
    jplatpat: "J-PlatPat 검색 준비 작업실",
    "literature-candidates": "문헌 후보 수집 작업실",
    "family-normalize": "특허 패밀리 정규화 작업실",
    "representative-claim": "대표 청구항 선출 작업실",
    "evidence-ledger": "근거원장 연결 작업실",
  };

  return titles[step.id] ?? `${step.title} · ${sceneMeta[scene].title}`;
}

function inferOpenKitchenScene(step: OpenKitchenStep): OpenKitchenScene {
  const text = `${step.id} ${step.title} ${step.purpose} ${step.detail}`.toLowerCase();
  const searchIds = ["ko-query", "en-query", "ipc-cpc", "kipris", "google-patents", "uspto", "jplatpat", "literature-candidates", "family-normalize", "representative-claim", "evidence-ledger"];

  if (searchIds.includes(step.id)) return "search";
  if (includesAny(text, ["점수", "산출", "계산", "충돌도", "공백 벡터", "우선순위", "랭킹", "품질지수", "score", "calculate", "rqi"])) return "calculate";
  if (includesAny(text, ["청구항", "명세서", "기술문제", "해결수단", "구성요소", "초안", "보정안", "claim", "draft", "specification"])) return "draft";
  if (includesAny(text, ["제안서", "기술거래", "매각", "라이선싱", "요약서", "패키지", "다운로드", "transfer", "package", "licensing"])) return "package";
  return "search";
}

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}
