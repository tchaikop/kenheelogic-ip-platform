import { Calculator, FileStack, Search, ScrollText, X } from "lucide-react";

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
  { label: string; title: string; Icon: typeof Search }
> = {
  search: { label: "Search Workbench", title: "검색·자료 수집 작업실", Icon: Search },
  calculate: { label: "Calculation Workbench", title: "계산·점수 산출 작업실", Icon: Calculator },
  draft: { label: "Drafting Workbench", title: "명세서·청구항 작성 작업실", Icon: ScrollText },
  package: { label: "Package Workbench", title: "기술거래 패키지 작업실", Icon: FileStack },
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
    <div className="fixed inset-0 z-[70] pointer-events-none">
      <div className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]" aria-hidden="true" />
      <section
        data-open-kitchen-step-id={step.id}
        data-open-kitchen-scene={scene}
        className="pointer-events-auto fixed bottom-5 left-1/2 max-h-[78vh] w-[min(900px,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-2xl border border-cyan-200/75 bg-cyan-50 p-5 text-slate-950 shadow-[0_32px_120px_rgba(8,47,73,0.62),0_0_0_1px_rgba(8,145,178,0.28),0_0_64px_rgba(34,211,238,0.28)] md:bottom-auto md:left-auto md:right-[470px] md:top-[12vh] md:translate-x-0"
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-cyan-700/15 pb-4">
          <div className="flex min-w-0 gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-600/30 bg-cyan-900 text-cyan-50 shadow-[0_0_24px_rgba(8,145,178,0.26)]">
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan-800">
                {meta.label}
              </div>
              <h2 className="mt-1 text-xl font-black text-slate-950">{getOpenKitchenTitle(step, scene)}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-700">{step.detail}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md border border-cyan-700/25 bg-white px-2 py-1.5 text-xs font-semibold text-cyan-900 transition hover:bg-cyan-100"
            aria-label="Close Open Kitchen workspace"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-3">
          <div className="grid gap-3 md:grid-cols-[1fr_1.2fr]">
            <Info label="작업 목적" value={step.purpose} />
            <Info label="현재 작업실" value={`${meta.title} · ${step.title}`} />
          </div>

          {scene === "search" && <SearchScene step={step} />}
          {scene === "calculate" && <CalculateScene step={step} />}
          {scene === "draft" && <DraftScene step={step} />}
          {scene === "package" && <PackageScene step={step} />}

          {waitingForAnswer && (
            <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 shadow-[0_0_18px_rgba(251,191,36,0.2)]">
              <div className="font-bold">사용자 의도 확인 대기</div>
              <p className="mt-1 leading-5">
                하단 IP 작업 시작 입력창에 답변하면 이 하위 작업의 처리 전략에 반영됩니다.
              </p>
            </div>
          )}

          {answer && (
            <div className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-950">
              <div className="font-bold">사용자 의도 반영</div>
              <p className="mt-1 leading-5">{answer}</p>
              <ul className="mt-2 grid gap-1 text-emerald-900">
                <li>국내 적용 가능성이 높은 문헌을 우선 정렬합니다.</li>
                <li>등록가능성을 높이기 위해 청구항 충돌 위험이 큰 문헌은 후순위 처리합니다.</li>
                <li>한국 규제·인프라 조건을 결과 정규화 기준에 반영합니다.</li>
              </ul>
            </div>
          )}

          {step.visibleWork && step.visibleWork.length > 0 && (
            <InfoList label="작업 로그" values={step.visibleWork} />
          )}
          {step.formulas && step.formulas.length > 0 && <FormulaPanel formulas={step.formulas} />}
          {step.tables && step.tables.length > 0 && <OutputTables tables={step.tables} />}
          {step.outputSummary && (
            <div className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1.5 text-xs font-medium text-emerald-900">
              {step.outputSummary}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function inferOpenKitchenScene(step: OpenKitchenStep): OpenKitchenScene {
  const text = `${step.id} ${step.title} ${step.purpose} ${step.detail}`.toLowerCase();

  if (
    includesAny(text, [
      "점수",
      "산출",
      "계산",
      "충돌도",
      "공백 벡터",
      "우선순위",
      "랭킹",
      "품질지수",
      "score",
      "calculate",
      "rqi",
    ])
  ) {
    return "calculate";
  }

  if (
    includesAny(text, [
      "청구항",
      "명세서",
      "기술문제",
      "해결수단",
      "구성요소",
      "초안",
      "보정안",
      "claim",
      "draft",
      "specification",
    ])
  ) {
    return "draft";
  }

  if (
    includesAny(text, [
      "제안서",
      "기술거래",
      "매각",
      "라이선싱",
      "요약서",
      "패키지",
      "다운로드",
      "transfer",
      "package",
      "licensing",
    ])
  ) {
    return "package";
  }

  return "search";
}

function SearchScene({ step }: { step: OpenKitchenStep }) {
  return (
    <div className="grid gap-3">
      <Info
        label="검색식"
        value={'("urban air mobility" OR "UAM" OR "vertiport") AND ("landing sequence" OR "slot allocation" OR "operation procedure")'}
      />
      <InfoList
        label="자료 소스"
        values={["KIPRIS", "Google Patents", "USPTO", "Espacenet", "J-PlatPat"]}
      />
      <InfoList
        label="작업 로그"
        values={[
          "검색식 적용",
          "후보 문헌 수집",
          "중복 문헌 제거",
          "대표 문헌 후보 정리",
          "근거원장 연결",
        ]}
      />
      {step.id === "ipc-cpc" ? <IpcCpcTable /> : <LiteratureCandidateTable />}
      <EvidencePanel />
    </div>
  );
}

function CalculateScene({ step }: { step: OpenKitchenStep }) {
  return (
    <div className="grid gap-3">
      <Info
        label="계산식"
        value="priorityScore = policySignalScore * 0.25 + procurementSignalScore * 0.20 + corporateFilingSignalScore * 0.15 + claimNonCollisionScore * 0.25 + koreaGapScore * 0.15"
      />
      <OpenKitchenTable
        title="점수 산출 표"
        columns={["항목", "값", "가중치", "반영 점수"]}
        rows={[
          ["정책 신호", 88, "0.25", 22],
          ["공공발주 신호", 90, "0.20", 18],
          ["기업출원 신호", 93, "0.15", 14],
          ["청구항 비충돌", 68, "0.25", 17],
          ["한국 적용 공백", 80, "0.15", 12],
          ["우선순위 점수", 83, "1.00", 83],
        ]}
      />
      <InfoList
        label="검증 연결"
        values={["데이터 기준일 확인", "점수모델 버전 확인", "근거원장 ID 연결", step.outputSummary ?? "계산 결과 준비"]}
      />
      <EvidencePanel />
    </div>
  );
}

function DraftScene({ step }: { step: OpenKitchenStep }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Info label="기술문제" value="버티포트 도착 수요가 급증할 때 착륙 순서와 슬롯 배정 책임을 일관되게 기록하기 어렵습니다." />
      <Info label="해결수단" value="운항 조건, 가용 슬롯, 충돌 위험도를 결합해 착륙 순서를 조정하는 제어 모듈을 구성합니다." />
      <InfoList
        label="구성요소"
        values={["슬롯 배정 모듈", "운항 조건 수집부", "충돌 위험도 계산부", "책임기록 저장부"]}
      />
      <Info label="청구항 방향" value="시스템 청구항을 중심으로 넓은 권리범위를 잡고, 데이터 처리 조건은 종속항으로 분리합니다." />
      <Info label="도면/부호 계획" value="시스템 블록도, 데이터 흐름도, 책임기록 테이블을 우선 구성합니다." />
      <Info label="현재 산출물" value={step.outputSummary ?? "명세서 구조화 패키지 준비"} />
    </div>
  );
}

function PackageScene({ step }: { step: OpenKitchenStep }) {
  return (
    <div className="grid gap-3">
      <Info label="비기밀 요약" value="UAM 착륙 순서와 버티포트 슬롯 배정을 안전하게 조정하는 운항관리 기술입니다." />
      <OpenKitchenTable
        title="기술거래 자료 구조"
        columns={["구성", "내용", "상태"]}
        rows={[
          ["적용시장", "UAM 운항관리, 버티포트 운영, 공공교통 관제", "정리"],
          ["수요처 후보", "항공교통 플랫폼, 지자체 실증사업, 버티포트 운영사", "정리"],
          ["제안서", "비기밀 1페이지 제안서", "준비"],
          ["라이선싱 검토", "권리범위, 공개 가능 정보, 협상 포인트", "준비"],
          ["다운로드 산출물", "Word DOCX, PDF, 근거원장 JSON", "준비"],
        ]}
      />
      <InfoList
        label="패키지 산출물"
        values={["기술거래 요약자료", "비기밀 제안서", "라이선싱 검토자료", "근거원장 요약"]}
      />
      <EvidencePanel />
    </div>
  );
}

function IpcCpcTable() {
  return (
    <OpenKitchenTable
      title="IPC/CPC 후보"
      columns={["후보 코드", "코드 설명", "선택 이유"]}
      rows={[
        ["B64F", "Ground or aircraft-carrier-deck installations", "버티포트 지상 인프라와 이착륙 절차를 포함"],
        ["G08G", "Traffic control systems", "항공교통관리와 슬롯 배정 제어에 대응"],
        ["G05D", "Systems for controlling position or course", "항공기 위치·경로 제어 조건을 확장 검색"],
      ]}
    />
  );
}

function LiteratureCandidateTable() {
  return (
    <OpenKitchenTable
      title="문헌 후보 표"
      columns={["문헌번호", "출원인", "공개일", "제목", "국가", "관련도"]}
      rows={[
        ["US20240123456A1", "Aero Mobility Inc.", "2024-04-11", "Vertiport landing sequence control", "US", 91],
        ["KR20230098765A", "한국항공기술원", "2023-09-18", "도심항공교통 착륙 슬롯 배정 방법", "KR", 88],
        ["JP2022123456A", "SkyRoute Systems", "2022-12-02", "Flight corridor allocation system", "JP", 81],
      ]}
    />
  );
}

function EvidencePanel() {
  return (
    <div className="grid gap-2 md:grid-cols-2">
      <Info label="근거원장 ID" value="EL-UAM-2026-0017" />
      <Info label="데이터 기준일" value="2026-05-27" />
      <Info label="검색식 버전" value="query-v0.1" />
      <Info label="점수모델 버전" value="gap-score-v0.1" />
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

function FormulaPanel({ formulas }: { formulas: FormulaBlock[] }) {
  return (
    <div className="grid gap-2">
      {formulas.map((formula) => (
        <div key={formula.title} className="rounded-md border border-cyan-700/15 bg-white px-3 py-2 text-xs">
          <div className="font-bold text-cyan-950">{formula.title}</div>
          <pre className="mt-2 whitespace-pre-wrap rounded bg-slate-950 px-3 py-2 text-cyan-50">{formula.expression}</pre>
          <div className="mt-2 text-slate-700">{formula.result}</div>
        </div>
      ))}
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
    <div className="overflow-hidden rounded-md border border-cyan-700/15 bg-white">
      <div className="border-b border-cyan-700/10 bg-cyan-100/70 px-3 py-2 text-xs font-bold text-cyan-950">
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

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-cyan-700/15 bg-white/90 px-3 py-2 text-xs">
      <div className="font-bold text-cyan-950">{label}</div>
      <div className="mt-1 leading-5 text-slate-700">{value}</div>
    </div>
  );
}

function InfoList({ label, values }: { label: string; values: string[] }) {
  return (
    <div className="rounded-md border border-cyan-700/15 bg-white/90 px-3 py-2 text-xs">
      <div className="font-bold text-cyan-950">{label}</div>
      <ul className="mt-2 grid gap-1 text-slate-700">
        {values.map((value) => (
          <li key={value} className="leading-5">
            {value}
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

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}
