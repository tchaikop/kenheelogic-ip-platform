const analysisFlow = [
  ["수요 신호", "정책·국가 R&D·실증사업·공공발주·규제 변화·기업출원 동향"],
  ["특허망 정규화", "국내외 특허문헌을 패밀리와 대표 청구항 기준으로 비교"],
  ["불균형 탐지", "수요가 커지는 속도에 비해 특허밀도가 낮은 기술영역 식별"],
  ["후보 근거화", "구성요소 매칭과 국내 적용 조건을 검토해 공백 후보와 근거 연결"],
];

const faqItems = [
  {
    question: "일반적인 특허 검색과 특허망 분석은 무엇이 다른가요?",
    answer:
      "키워드와 유사문헌을 찾는 데서 끝나지 않습니다. 정책과 공공수요, 기업의 출원 움직임, 특허 패밀리와 대표 청구항을 함께 비교해 수요에 비해 권리화가 충분하지 않은 영역을 찾습니다.",
  },
  {
    question: "정책-특허 불균형은 무엇을 의미하나요?",
    answer:
      "국가 연구개발 계획, 실증사업, 공공발주, 규제 변화와 기업출원 같은 수요 신호가 강해지는 데 비해 관련 특허의 밀도가 낮은 상태를 의미합니다. 플랫폼은 이 차이를 특허 공백 후보 탐색의 출발점으로 사용합니다.",
  },
  {
    question: "AI가 제시한 특허 공백 후보의 근거를 확인할 수 있나요?",
    answer:
      "후보가 어떤 데이터 기준일과 문헌, 검색 범위, 구성요소 비교를 바탕으로 생성됐는지 근거원장에 연결합니다. 신규 문헌이 추가되면 기존 후보를 버리지 않고 변동 이유를 추적할 수 있도록 갱신합니다.",
  },
  {
    question: "공개 화면에서 실제 분석을 실행할 수 있나요?",
    answer:
      "공개 화면에서는 특허망 분석의 원리와 자동 시연을 볼 수 있습니다. 실제 데이터 분석, 후보 생성, 근거 리포트와 후속 명세서 연계 기능은 캔히로직 프리미엄 회원에게 제공되는 작업 영역입니다.",
  },
];

export function AioDiscoverySummary() {
  return (
    <section
      aria-labelledby="aio-discovery-summary-title"
      className="rounded-lg border border-cyan-100/15 bg-slate-950/72 px-6 py-8 text-slate-200 shadow-[0_0_0_1px_rgba(255,255,255,0.03),0_0_28px_rgba(34,211,238,0.08)] backdrop-blur sm:px-8 lg:px-12 lg:py-12"
    >
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200/75">
          PATENT NETWORK GAP INTELLIGENCE
        </p>
        <h2 id="aio-discovery-summary-title" className="mt-3 max-w-4xl text-2xl font-black leading-tight text-white sm:text-3xl">
          특허망 분석은 ‘많이 출원된 곳’이 아니라<br className="hidden sm:block" /> ‘수요에 비해 비어 있는 곳’을 찾습니다
        </h2>
        <p className="mt-5 max-w-4xl text-base leading-8 text-slate-300">
          캔히로직 특허망 분석 플랫폼은 정책문서, 국가 연구개발 계획, 실증사업,
          공공기관 발주, 규제 변화와 기업출원 동향을 국내외 특허문헌과 함께 비교합니다.
          이를 통해 정책·시장 수요가 커지는 속도에 비해 특허밀도가 낮은
          <strong className="font-extrabold text-slate-900"> 정책-특허 불균형 영역</strong>을 식별하고,
          권리화 검토가 필요한 특허 공백 후보를 구조화합니다.
        </p>
        <p className="mt-3 max-w-4xl text-base leading-8 text-slate-600">
          단순한 AI 아이디어 추천이나 키워드 검색이 아닙니다. 특허 패밀리 정규화,
          대표 청구항의 구성요소 비교, 해외 선행기술과 국내 규제·인프라·조달 조건의 차이,
          후보별 근거문헌과 변경 이력을 연결해 결과의 설명가능성과 재현성을 높이는 것이 핵심입니다.
        </p>

        <div className="mt-9 border-y border-teal-900/15 py-7">
          <ol className="grid gap-6 md:grid-cols-4 md:gap-0">
            {analysisFlow.map(([title, text], index) => (
              <li key={title} className="relative md:px-5 md:first:pl-0 md:last:pr-0">
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-black text-teal-600/35">0{index + 1}</span>
                  <h3 className="font-extrabold text-slate-900">{title}</h3>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                {index < analysisFlow.length - 1 && (
                  <span aria-hidden="true" className="absolute right-0 top-3 hidden h-8 w-px bg-gradient-to-b from-transparent via-teal-400/40 to-transparent md:block" />
                )}
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-9 grid gap-8 lg:grid-cols-[1.08fr_.92fr] lg:gap-14">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">EVIDENCE, NOT GUESSWORK</p>
            <h3 className="mt-2 text-xl font-black text-slate-900">추천보다 중요한 것은 근거가 남는가입니다</h3>
            <p className="mt-4 text-sm leading-7 text-slate-600">
              후보마다 데이터 기준일, 참조 문헌, 검색 범위, 대표 청구항과 구성요소 비교 결과를
              근거원장으로 연결합니다. 새로운 정책이나 특허문헌이 추가되면 후보의 점수와 순위가
              왜 달라졌는지 추적할 수 있도록 갱신합니다. 공개 페이지에서는 이 분석 철학과 흐름만
              설명하며, 세부 점수 산식과 구현 구조는 공개하지 않습니다.
            </p>
          </div>
          <div className="border-l-4 border-amber-400 bg-amber-50/80 px-5 py-5 text-slate-700 shadow-[0_12px_28px_rgba(120,84,28,0.08)]">
            <p className="text-sm font-black text-amber-900">공개 시연과 프리미엄 작업 영역</p>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              방문자는 가운데 작업장의 자동 시연을 통해 특허 공백 탐색과 후보 검토 흐름을 볼 수 있습니다.
              실제 분석 실행, 후보 데이터 객체 생성, 근거 리포트 확인과 후속 명세서 연계는
              프리미엄 회원에게 제공되는 기능입니다. 자동 시연은 페이지를 강제로 이동시키지 않습니다.
            </p>
          </div>
        </div>

        <div className="mt-12">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">QUESTIONS & ANSWERS</p>
          <h3 className="mt-2 text-xl font-black text-slate-900">특허망 분석 핵심 질문</h3>
          <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
            {faqItems.map((item) => (
              <details key={item.question} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-extrabold text-slate-900">
                  {item.question}
                  <span className="text-xl font-light text-teal-700 transition group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-4xl pt-3 text-sm leading-7 text-slate-600">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>

        <p className="mt-7 text-xs leading-5 text-slate-500">
          본 플랫폼은 특허 공백 탐색과 전략 검토를 지원합니다. 구체적인 출원 여부,
          등록가능성 및 권리범위에 대한 최종 판단은 관련 전문가의 검토가 필요합니다.
        </p>
      </div>
    </section>
  );
}
