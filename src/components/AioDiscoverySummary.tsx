import { useEffect, useState } from "react";

type GuideStatus = "guide" | "manual" | "complete";

const faqItems = [
  {
    question: "IP 전략 플랫폼이란 무엇인가요?",
    answer:
      "IP 전략 플랫폼은 아이디어와 산업문제를 특허 데이터로 분석하고, 권리화 후보 선정부터 특허 명세서 작성, IP 포트폴리오 구성, 기술이전·라이선싱·특허 매각을 위한 사업화 자료 준비까지 연결하는 지식재산 전략 시스템입니다.",
  },
  {
    question: "특허 공백 분석은 무엇을 찾나요?",
    answer:
      "정책자료, 공공발주, 시장 수요, 기업 출원과 국내외 특허문헌을 함께 비교해 기존 권리가 충분히 채우지 못한 기술영역과 새로운 출원 후보를 찾습니다. 단순 키워드 검색을 넘어 특허망과 청구항의 빈틈을 검토하는 과정입니다.",
  },
  {
    question: "AI 특허 명세서 자동화는 어떻게 활용되나요?",
    answer:
      "선정된 특허 후보를 바탕으로 발명의 구성, 해결하려는 문제, 효과와 청구항 구조를 정리하고, 등록가능성 관점의 명세서 초안 생성과 AI 자기점검·규칙 기반 검증을 지원합니다. 최종 출원 판단과 법률 검토는 전문가의 확인이 필요합니다.",
  },
  {
    question: "IP 수익화와 특허 수익화는 어떻게 준비하나요?",
    answer:
      "특허의 기술가치와 사업 적용 가능성을 설명할 수 있도록 비기밀 제안서, 기술거래 자료, 특허 매각 검토자료, 라이선싱 협상자료를 준비합니다. 권리 확보에서 끝나지 않고 기술이전, 공동사업, 라이선스와 매각 가능성까지 연결하는 것이 목적입니다.",
  },
  {
    question: "특허 포트폴리오 전략도 지원하나요?",
    answer:
      "후보 기술을 개별 특허 한 건으로만 보지 않고 핵심특허, 방어특허, 후속출원과 사업화 우선순위로 구분해 IP 포트폴리오를 구성합니다. 출원가치 점수와 근거자료를 함께 관리해 전략적 의사결정을 돕습니다.",
  },
  {
    question: "누구나 플랫폼 기능을 직접 사용할 수 있나요?",
    answer:
      "플랫폼의 구조와 자동안내는 누구나 볼 수 있지만 실제 특허 분석, 명세서 생성, 검증과 기술거래 자료 생성 기능의 조작은 캔히로직 프리미엄 회원 영역입니다. 공개 화면은 서비스 원리와 작업 흐름을 이해하기 위한 안내용입니다.",
  },
];

export function AioDiscoverySummary() {
  const [guideStatus, setGuideStatus] = useState<GuideStatus>("guide");

  useEffect(() => {
    const switchToManual = () => setGuideStatus((current) => current === "guide" ? "manual" : current);
    const options: AddEventListenerOptions = { capture: true };
    window.addEventListener("pointerdown", switchToManual, options);
    window.addEventListener("keydown", switchToManual, options);
    window.addEventListener("focusin", switchToManual, options);
    const completionTimer = window.setTimeout(
      () => setGuideStatus((current) => current === "guide" ? "complete" : current),
      38000,
    );

    return () => {
      window.removeEventListener("pointerdown", switchToManual, options);
      window.removeEventListener("keydown", switchToManual, options);
      window.removeEventListener("focusin", switchToManual, options);
      window.clearTimeout(completionTimer);
    };
  }, []);

  const stopGuide = () => setGuideStatus("manual");
  const restartGuide = () => window.location.reload();

  return (
    <>
      <aside
        aria-live="polite"
        aria-label="플랫폼 자동 안내 상태"
        className="fixed right-0 top-1/2 z-[60] w-[min(18rem,calc(100vw-1.25rem))] -translate-y-1/2 rounded-l-2xl border border-r-0 border-teal-300/45 bg-slate-950/95 p-4 text-white shadow-[-16px_18px_46px_rgba(15,32,51,0.28)] backdrop-blur-xl"
        data-interactive-zone="guide-status-curtain"
      >
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">
          <span className={["h-2.5 w-2.5 rounded-full bg-teal-300 shadow-[0_0_14px_rgba(94,234,212,0.95)]", guideStatus === "guide" ? "animate-pulse" : ""].join(" ")} />
          {guideStatus === "guide" ? "자동 안내 중" : guideStatus === "complete" ? "자동 안내 완료" : "수동 보기"}
        </div>
        <p className="mt-2 text-xs leading-5 text-slate-300">
          {guideStatus === "guide"
            ? "프리미엄 IP 전략 플랫폼의 작동 흐름을 자동으로 보여드리고 있습니다."
            : guideStatus === "complete"
              ? "플랫폼의 전체 작업 흐름 안내가 끝났습니다."
              : "자동 이동을 멈췄습니다. 공개 화면에서 플랫폼의 구조를 살펴볼 수 있습니다."}
        </p>
        <button
          type="button"
          onClick={guideStatus === "guide" ? stopGuide : restartGuide}
          className="mt-3 w-full rounded-lg border border-teal-200/35 bg-teal-300/15 px-3 py-2 text-sm font-bold text-teal-50 transition hover:border-teal-200/70 hover:bg-teal-300/25"
        >
          {guideStatus === "guide" ? "수동 전환" : "자동 안내 시작"}
        </button>
        <p className="mt-2 text-[10px] leading-4 text-slate-400">
          실제 분석·생성 기능의 조작은 프리미엄 회원에게 제공됩니다.
        </p>
      </aside>

      <section
        aria-labelledby="aio-discovery-summary-title"
        className="rounded-lg border border-cyan-100/15 bg-slate-950/72 p-5 text-slate-200 shadow-[0_0_0_1px_rgba(255,255,255,0.03),0_0_28px_rgba(34,211,238,0.08)] backdrop-blur"
      >
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200/75">
            KENHEELOGIC IP STRATEGY KNOWLEDGE BASE
          </p>
          <h2 id="aio-discovery-summary-title" className="mt-2 text-2xl font-bold text-white">
            캔히로직 전략 IP 플랫폼: 특허 발굴부터 IP 수익화까지
          </h2>
          <div className="mt-4 grid gap-4 text-sm leading-7 text-slate-300">
            <p>
              캔히로직 전략 IP 플랫폼은 산업문제와 아이디어를 특허 데이터로 분석해
              특허 공백을 발견하고, 출원 후보 평가, 특허 명세서 자동화, 등록가능성 검증,
              IP 포트폴리오 설계와 기술거래·특허 매각·라이선싱 자료 준비를 하나의 흐름으로
              연결하는 AI 기반 지식재산 전략 플랫폼입니다.
            </p>
            <p>
              캔히로직과 차이콥 전략 IP연구소의 연구 흐름을 바탕으로 정책자료, 공공발주,
              기업출원, 국내외 특허문헌과 시장수요를 함께 검토합니다. 분석 결과는 근거원장에
              기록해 어떤 자료와 판단으로 특허 후보가 만들어졌는지 추적할 수 있도록 설계했습니다.
            </p>

            <div className="rounded-xl border border-amber-300/45 bg-amber-50/95 p-4 text-slate-700 shadow-[0_12px_30px_rgba(146,92,20,0.10)]">
              <div className="text-sm font-extrabold text-amber-800">공개 설명과 프리미엄 작동 권한</div>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                이 페이지의 플랫폼 개요, 작업단계와 자동안내는 누구나 볼 수 있습니다.
                다만 특허 공백 분석 실행, 후보 데이터 생성, 명세서와 청구항 생성,
                검증 및 기술거래 자료 생성 등 실제 기능의 조작은 캔히로직 프리미엄 회원 영역입니다.
                자동안내는 일반 방문자도 플랫폼이 어떻게 움직이는지 이해할 수 있도록 제공됩니다.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-md border border-red-300/40 bg-red-500/10 px-3 py-1.5 text-sm font-semibold text-red-100 shadow-[0_0_18px_rgba(248,113,113,0.18)]">
                Patent Filed: 10-2026-0095263
              </span>
              <span className="rounded-md border border-red-300/40 bg-red-500/10 px-3 py-1.5 text-sm font-semibold text-red-100 shadow-[0_0_18px_rgba(248,113,113,0.18)]">
                Spec Automation Patent: 10-2026-0020536
              </span>
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">4단계 전략 IP 생산 파이프라인</h3>
              <p className="mt-1 text-sm text-slate-600">
                특허 아이디어 발굴에서 권리화와 IP 사업화 준비까지 단계별 근거를 연결합니다.
              </p>
              <div className="mt-3 grid gap-2 md:grid-cols-2">
                <SummaryLine
                  label="Stage 1 · 특허 공백 지도"
                  text="정책자료, 공공발주, 기업출원, 국내외 특허문헌을 비교해 특허망의 빈틈과 신규 출원 기회를 탐색합니다."
                />
                <SummaryLine
                  label="Stage 2 · 후보 랭킹과 특허 포트폴리오"
                  text="후보 데이터 객체를 만들고 기술성·시장성·권리화 가능성의 근거를 모아 출원가치 점수와 우선순위를 계산합니다."
                />
                <SummaryLine
                  label="Stage 3 · 명세서와 청구항 자동화"
                  text="등록가능성 관점의 특허 명세서 초안, 청구항 구조화, AI 자기점검과 규칙 기반 검증을 수행합니다."
                />
                <SummaryLine
                  label="Stage 4 · IP 수익화와 기술거래"
                  text="기술이전, 특허 매각, 공동사업과 라이선싱 검토에 필요한 비기밀 제안서와 기술거래 자료를 준비합니다."
                />
              </div>
            </div>

            <div className="grid gap-3 lg:grid-cols-3">
              <KnowledgeCard
                title="IP 전략과 특허 전략"
                text="핵심특허, 방어특허, 후속출원과 사업화 우선순위를 구분해 지식재산을 기업의 기술·시장 전략과 연결합니다."
              />
              <KnowledgeCard
                title="AI 특허 자동화"
                text="특허 검색, 공백 분석, 후보평가, 명세서 생성과 검증 과정에서 AI를 활용하되 판단 근거가 남도록 설계합니다."
              />
              <KnowledgeCard
                title="IP 사업화와 수익화"
                text="확보한 권리를 기술이전, 특허 매각, 라이선스, 공동개발과 사업제안으로 연결할 수 있도록 자료를 구조화합니다."
              />
            </div>

            <div className="border-t border-teal-900/10 pt-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">Questions & Answers</p>
              <h3 className="mt-1 text-xl font-extrabold text-slate-900">
                IP 전략·특허 자동화·특허 수익화 자주 묻는 질문
              </h3>
              <div className="mt-4 grid gap-3 lg:grid-cols-2">
                {faqItems.map((item) => (
                  <article key={item.question} className="rounded-xl border border-slate-200 bg-white/90 p-4 shadow-[0_8px_22px_rgba(30,55,65,0.07)]">
                    <h4 className="font-extrabold text-slate-900">{item.question}</h4>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{item.answer}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-teal-300/35 bg-gradient-to-r from-teal-950 to-slate-900 p-5 text-white shadow-[0_16px_38px_rgba(15,32,51,0.20)]">
              <h3 className="text-lg font-extrabold">캔히로직의 하위 IP 플랫폼</h3>
              <p className="mt-2 text-sm leading-6 text-slate-200">
                본 플랫폼은 별도의 독립 회사나 서비스 주소로 운영되는 것이 아니라
                캔히로직 공식 홈페이지 안에서 연결되는 하위 플랫폼입니다.
                차이콥 전략 IP연구소, 특허망 분석, 특허 명세서 자동화와 IP 사업화 콘텐츠는
                캔히로직의 지식재산 전략 체계 안에서 함께 운영됩니다.
              </p>
              <a
                href="https://kenheelogic.com/"
                className="mt-4 inline-flex rounded-full border border-teal-200/40 bg-teal-300/15 px-4 py-2 text-sm font-bold text-teal-50 transition hover:bg-teal-300/25"
              >
                캔히로직 공식 홈페이지
              </a>
            </div>

            <p className="text-xs leading-5 text-slate-500">
              안내: 본 플랫폼은 특허전략 수립과 자료 준비를 지원하는 시스템입니다.
              구체적인 출원, 등록가능성 및 권리범위에 대한 최종 판단은 관련 전문가의 검토가 필요합니다.
            </p>
          </div>
        </div>
      </section>
    </>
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

function KnowledgeCard({ title, text }: { title: string; text: string }) {
  return (
    <article className="rounded-xl border border-teal-200/55 bg-gradient-to-br from-white to-teal-50 p-4 shadow-[0_10px_28px_rgba(8,87,95,0.10)]">
      <h3 className="font-extrabold text-teal-900">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
    </article>
  );
}
