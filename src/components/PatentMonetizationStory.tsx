import { patentNetworkImage } from "../assets/patentNetworkImage";

const decisions = [
  {
    number: "01",
    label: "DISCOVER",
    title: "어디가 비어 있는가",
    description: "국내외 특허문헌과 산업 신호를 연결해 단순 유사문헌 목록이 아닌 권리의 빈 공간을 찾습니다.",
    evidence: "특허 공백 지도 · 후보군",
  },
  {
    number: "02",
    label: "DECIDE",
    title: "무엇을 먼저 권리화할 것인가",
    description: "기술성, 등록가능성, 확장성과 사업 활용도를 함께 비교해 출원 후보의 순서를 정합니다.",
    evidence: "후보 랭킹 · 포트폴리오",
  },
  {
    number: "03",
    label: "BUILD",
    title: "어떤 권리와 자료로 만들 것인가",
    description: "선택한 후보를 명세서와 청구항으로 구조화하고 기업 검토와 기술거래에 필요한 자료까지 연결합니다.",
    evidence: "명세서 · 거래자료",
  },
];

const outputs = [
  ["특허망 탐색 결과", "관련 특허를 나열하는 데서 끝나지 않고 IP 공백의 위치, 기술 관계와 판단 근거를 남깁니다."],
  ["출원·포트폴리오 판단", "왜 이 후보를 선택했는지 등록가능성, 사업 활용도와 출원 우선순위를 확인할 수 있습니다."],
  ["명세서·청구항 결과", "선택된 기술을 특허 명세서 자동화와 청구항 설계에 사용할 수 있는 권리화 구조로 전환합니다."],
  ["IP 수익화 결과", "기술이전, 특허 매각, 라이선싱과 기술거래 검토에 필요한 설명 자료로 확장합니다."],
];

const questions = [
  ["아이디어를 대신 만들어 주는 서비스인가요?", "아닙니다. 이 플랫폼의 중심은 막연한 아이디어 생성이 아니라 특허 데이터에서 권리화할 후보를 발견하고 판단 근거를 만드는 것입니다."],
  ["특허망 분석은 플랫폼에서 어떻게 쓰이나요?", "특허 사이의 기술·출원인·분류·청구항 관계를 읽어 후보 영역을 좁히고, 국내 권리 공백과 출원 우선순위를 판단하는 입력으로 사용합니다."],
  ["자동 시연에서 무엇을 확인할 수 있나요?", "특허 공백 탐색부터 후보 랭킹, 명세서·청구항 구조화, 기술거래 자료 준비까지 이어지는 네 단계의 IP 전략 작업 흐름을 확인할 수 있습니다."],
  ["특허를 어떻게 수익화 자료로 연결하나요?", "권리화 후보의 적용시장과 활용 근거를 정리해 기술이전, 특허 매각, 라이선싱 협상에 필요한 비기밀 설명 자료와 IP 사업화 검토 자료로 연결합니다."],
];

export function PatentMonetizationStory() {
  return (
    <div className="patent-story">
      <section className="story-question">
        <span className="eyebrow">THE STARTING QUESTION</span>
        <h2>돈이 되는 특허는<br />어디에서 발견되는가</h2>
        <p>이 플랫폼은 발명 아이디어를 무작위로 제안하지 않습니다. 특허망 안에서 아직 권리로 채워지지 않은 영역을 찾고, 그중 무엇을 먼저 권리화할지 결정하는 작업 도구입니다.</p>
        <div className="story-question__metrics" aria-label="플랫폼 판단 흐름">
          <span><b>READ</b> 특허망을 읽고</span><i>→</i>
          <span><b>FILTER</b> 국내 공백을 좁히고</span><i>→</i>
          <span><b>DECIDE</b> 출원 순서를 정하고</span><i>→</i>
          <span><b>BUILD</b> 권리화 자료로 만든다</span>
        </div>
      </section>

      <section className="network-feature">
        <div className="network-feature__copy">
          <span className="eyebrow">WHY A NETWORK, NOT A LIST</span>
          <h2>개별 특허보다<br />특허 사이의 관계를 봅니다</h2>
          <p>비슷한 문헌을 많이 찾는 것과 권리화할 공백을 발견하는 것은 다릅니다. 이 플랫폼은 기술분류, 출원인, 청구항과 시장 신호의 연결을 따라가며 검토할 후보를 압축합니다.</p>
          <ul>
            <li><strong>연결</strong><span>흩어진 문헌을 기술 관계로 묶습니다.</span></li>
            <li><strong>공백</strong><span>국내 권리로 채워지지 않은 지점을 확인합니다.</span></li>
            <li><strong>선택</strong><span>출원 검토 가치가 높은 후보를 앞에 놓습니다.</span></li>
          </ul>
          <a href="https://www.youtube.com/shorts/9a9ir5iG6Us" target="_blank" rel="noreferrer">
            특허망 분석 영상 보기 <span>↗</span>
          </a>
        </div>
        <a className="network-feature__media" href="https://www.youtube.com/shorts/9a9ir5iG6Us" target="_blank" rel="noreferrer" aria-label="유튜브에서 특허망 분석 영상 보기">
          <img src={patentNetworkImage} alt="특허망의 연결 관계를 설명하는 영상 장면" />
          <span className="network-feature__play">▶</span>
          <em>WATCH THE ANALYSIS</em>
        </a>
      </section>

      <section className="decision-section">
        <div className="section-heading">
          <span className="eyebrow">A DECISION SYSTEM</span>
          <h2>검색 결과가 아니라 판단 과정을 제공합니다</h2>
          <p>자동화의 목적은 문서를 빨리 만드는 것이 아니라, 어떤 후보를 왜 선택했는지 설명 가능한 흐름을 만드는 것입니다.</p>
        </div>
        <div className="decision-grid">
          {decisions.map((item) => (
            <article key={item.number}>
              <div><span>{item.number}</span><em>{item.label}</em></div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <strong>{item.evidence}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="output-section">
        <div className="section-heading">
          <span className="eyebrow">WHAT THE PLATFORM LEAVES</span>
          <h2>각 단계에는 다음 판단에 사용할 결과가 남습니다</h2>
        </div>
        <div className="output-grid">
          {outputs.map(([title, description], index) => (
            <article key={title}>
              <span>0{index + 1}</span>
              <div><h3>{title}</h3><p>{description}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="platform-faq">
        <div className="section-heading">
          <span className="eyebrow">PLATFORM GUIDE</span>
          <h2>이 플랫폼을 이해하기 위한 네 가지 질문</h2>
        </div>
        <div className="platform-faq__list">
          {questions.map(([question, answer], index) => (
            <details key={question} open={index === 0}>
              <summary>{question}<span>+</span></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="story-conclusion">
        <span className="eyebrow">KENHEELOGIC IP WORKBENCH</span>
        <h2>공백을 발견하고,<br />선택의 근거를 권리로 연결합니다</h2>
        <p>위 자동 시연은 특허망 분석과 IP 공백 탐색, 출원 후보 판단, 명세서·청구항 구조화, 기술이전·특허 매각·라이선싱을 위한 IP 수익화 자료 준비가 하나의 작업 흐름으로 이어지는 모습을 보여줍니다.</p>
      </section>
    </div>
  );
}
