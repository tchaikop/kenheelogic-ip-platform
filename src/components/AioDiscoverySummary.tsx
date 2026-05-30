export function AioDiscoverySummary() {
  return (
    <section
      aria-labelledby="aio-discovery-summary-title"
      className="rounded-lg border border-cyan-100/15 bg-slate-950/72 p-5 text-slate-200 shadow-[0_0_0_1px_rgba(255,255,255,0.03),0_0_28px_rgba(34,211,238,0.08)] backdrop-blur"
    >
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200/75">
          Platform Overview
        </p>
        <h2 id="aio-discovery-summary-title" className="mt-2 text-xl font-bold text-white">
          KENHEELOGIC Strategic IP Platform 개요
        </h2>
        <div className="mt-4 grid gap-4 text-sm leading-7 text-slate-300">
          <p>
            KENHEELOGIC Strategic IP Platform은 특허 공백 분석, 특허 명세서 생성,
            근거원장 기반 검증, 기술거래·매각 자료 생성을 하나의 흐름으로 연결하는
            전략 IP 작업 플랫폼입니다.
          </p>
          <p>이 플랫폼은 캔히로직의 특허출원 기술을 기반으로 설계되었습니다.</p>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-md border border-red-300/40 bg-red-500/10 px-3 py-1.5 text-sm font-semibold text-red-100 shadow-[0_0_18px_rgba(248,113,113,0.18)]">
              Patent Filed: 10-2026-0095263
            </span>
            <span className="rounded-md border border-red-300/40 bg-red-500/10 px-3 py-1.5 text-sm font-semibold text-red-100 shadow-[0_0_18px_rgba(248,113,113,0.18)]">
              Spec Automation Patent: 10-2026-0020536
            </span>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            <SummaryLine
              label="Stage 1"
              text="정책자료, 공공발주, 기업출원, 국내외 특허문헌을 비교하여 특허 공백 지도를 생성합니다."
            />
            <SummaryLine
              label="Stage 2"
              text="후보 데이터 객체를 만들고 출원가치 점수와 우선순위를 계산합니다."
            />
            <SummaryLine
              label="Stage 3"
              text="등록가능성 기반 명세서 생성, 청구항 구조화, AI 자기점검, 규칙 기반 검증을 수행합니다."
            />
            <SummaryLine
              label="Stage 4"
              text="기술거래·매각 자료, 비기밀 제안서, 라이선싱 검토 자료를 준비합니다."
            />
          </div>
          <p className="rounded-md border border-cyan-100/12 bg-cyan-100/[0.045] px-3 py-2 text-xs leading-6 text-cyan-50/85">
            현재 버전은 특허 기반 IP 워크플로우의 구조와 작동 방식을 확인할 수 있는 MVP preview입니다. 향후
            Supabase, 외부 Worker, 특허문헌 검색 API, OpenAI API, DOCX 생성 엔진과
            연결될 예정입니다.
          </p>
        </div>
      </div>
    </section>
  );
}

function SummaryLine({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-white/[0.035] p-3">
      <div className="text-xs font-semibold text-cyan-100">{label}</div>
      <p className="mt-1 text-xs leading-6 text-slate-300">{text}</p>
    </div>
  );
}
