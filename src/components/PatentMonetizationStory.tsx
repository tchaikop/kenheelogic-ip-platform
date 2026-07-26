import { patentNetworkImage } from "../assets/patentNetworkImage";

const operations = [
  ["01", "특허 공백 지도 생성", "글로벌 특허 레이더와 KIPRIS를 교차해 국내에서 아직 권리화되지 않은 공백을 찾습니다."],
  ["02", "후보 랭킹·출원 포트폴리오", "미래 기술골목의 가치와 선점 가능성을 계산해 출원 우선순위를 정합니다."],
  ["03", "등록가능성 기반 명세서 생성", "선택한 공백을 청구항 구조와 권리 범위가 분명한 명세서로 바꿉니다."],
  ["04", "기술거래·매각 자료 생성", "출원 결과를 기업 검토, 협상, 라이선싱에 쓰이는 사업 언어로 전환합니다."],
];

const engine = [
  ["01", "글로벌 특허 레이더", "선진 기술의 권리 지형을 먼저 읽는다"],
  ["02", "KIPRIS 국내 공백 검증", "같은 기술이 이미 국내 권리화됐는지 확인한다"],
  ["03", "AI 기술골목 시뮬레이션", "향후 4년 안에 들어갈 길목을 예측한다"],
  ["04", "명세서 자동생성·특허출원", "기술골목을 권리 문서로 바꾼다"],
  ["05", "출원 직후 협상 준비", "출원번호를 받은 순간 협상 카드가 생긴다"],
  ["06", "기술평가·기업 접근", "발명을 기업 검토용 언어로 바꾼다"],
  ["07", "콘텐츠 홍보·라이선싱 실행", "기술은 설명되어야 팔린다"],
];

export function PatentMonetizationStory() {
  return (
    <div className="patent-story">
      <section className="story-question">
        <span className="eyebrow">THE QUESTION</span>
        <h2>돈이 되는 특허를<br />어떻게 발견하는 것일까?</h2>
        <p>출발점은 막연한 아이디어가 아닙니다. 세계의 권리 지형을 읽고, 국내의 비어 있는 권리와 앞으로 기업이 지나갈 기술골목을 찾아내는 일입니다.</p>
        <div className="story-question__metrics">
          <span><b>GLOBAL</b> 권리 지형</span>
          <i>→</i>
          <span><b>DOMESTIC</b> 국내 공백</span>
          <i>→</i>
          <span><b>FUTURE</b> 기술골목</span>
          <i>→</i>
          <span><b>VALUE</b> 수익화</span>
        </div>
      </section>

      <section className="network-feature">
        <div className="network-feature__copy">
          <span className="eyebrow">PATENT NETWORK ANALYSIS</span>
          <h2>점이 아니라 망을 읽어야<br />돈이 되는 공백이 보입니다</h2>
          <p>개별 특허의 유사성만 보는 것이 아니라 국가·기업·기술분류·청구항의 연결을 함께 읽습니다. 그 연결망에서 권리는 비어 있지만 산업의 이동이 집중될 지점을 찾아냅니다.</p>
          <a href="https://www.youtube.com/shorts/9a9ir5iG6Us" target="_blank" rel="noreferrer">
            특허망 분석 영상 보기 <span>↗</span>
          </a>
        </div>
        <a className="network-feature__media" href="https://www.youtube.com/shorts/9a9ir5iG6Us" target="_blank" rel="noreferrer" aria-label="유튜브에서 특허망 분석 영상 보기">
          <img src={patentNetworkImage} alt="특허망 분석을 설명하는 캔히로직 영상 장면" />
          <span className="network-feature__play">▶</span>
          <em>WATCH ON YOUTUBE</em>
        </a>
      </section>

      <section className="operation-map">
        <div className="section-heading">
          <span className="eyebrow">FROM SIGNAL TO ASSET</span>
          <h2>분석은 네 개의 실행 단계로 이어집니다</h2>
          <p>위 자동 시연 플랫폼이 실제로 수행하는 흐름입니다.</p>
        </div>
        <div className="operation-map__grid">
          {operations.map(([number, title, description]) => (
            <article key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{description}</p>
              <i aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>

      <section className="engine-section">
        <div className="section-heading">
          <span className="eyebrow">7-STEP MONETIZATION ENGINE</span>
          <h2>출원으로 끝나지 않는 특허 수익화 체계</h2>
          <p>발견·검증·예측·권리화·협상·기업 접근·라이선싱을 하나의 체계로 연결합니다.</p>
        </div>
        <div className="engine-track">
          {engine.map(([number, title, description]) => (
            <article key={number}>
              <span>{number}</span>
              <div><h3>{title}</h3><p>{description}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="story-conclusion">
        <span className="eyebrow">KENHEELOGIC METHOD</span>
        <h2>특허는 아이디어의 종착지가 아니라<br />시장의 길목을 선점하는 권리입니다</h2>
        <p>캔히로직 IP 플랫폼은 그 길목을 발견하고, 국내 공백을 검증하고, 기업이 검토할 수 있는 권리와 자료로 완성합니다.</p>
        <a href="https://kenheelogic.com">캔히로직으로 돌아가기 <span>→</span></a>
      </section>
    </div>
  );
}
