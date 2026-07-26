import type { ReactNode } from "react";

interface PublicProductShowcaseProps {
  statusBar: ReactNode;
  demo: ReactNode;
  console: ReactNode;
}

export function PublicProductShowcase({ statusBar, demo, console }: PublicProductShowcaseProps) {
  return (
    <section className="product-showcase" aria-labelledby="product-showcase-title">
      <div className="product-showcase__heading">
        <div>
          <span className="eyebrow">LIVE PATENT INTELLIGENCE</span>
          <h2 id="product-showcase-title">특허망이 권리화 전략으로 바뀌는 과정</h2>
          <p>일반 회원에게는 실제 플랫폼의 분석 흐름이 자동 시연됩니다.</p>
        </div>
        <span className="live-indicator"><i /> AUTO DEMO</span>
      </div>

      <div className="product-showcase__grid">
        <div className="product-demo-frame" aria-label="자동 실행 중인 IP 플랫폼 미리보기">
          <div className="product-demo-frame__chrome">
            <span /><span /><span />
            <strong>KENHEELOGIC / IP WORKBENCH</strong>
            <em>READ ONLY</em>
          </div>
          <div className="product-demo-frame__viewport">
            <div className="product-demo-frame__locked" aria-hidden="true">
              {statusBar}
              {demo}
              {console}
            </div>
            <div className="product-demo-frame__veil">
              <span>자동 분석 흐름을 재생 중입니다</span>
              <small>일반 회원은 미리보기만 가능합니다</small>
            </div>
          </div>
        </div>

        <aside className="access-card" aria-labelledby="access-card-title">
          <div className="access-card__signal"><span /><span /><span /></div>
          <span className="eyebrow">CONTROLLED ACCESS</span>
          <h3 id="access-card-title">프리미엄 회원 전용</h3>
          <p className="access-card__lead">자동 시연 너머의 분석 조건 설정, 후보 검토, 명세서 생성과 거래자료 작성은 제한된 작업 영역입니다.</p>
          <ul>
            <li><b>일반 회원</b><span>자동 시연 열람</span></li>
            <li><b>프리미엄 회원</b><span>현재 운영 전</span></li>
            <li><b>관리자</b><span>김근희 · 조상철</span></li>
          </ul>
          <button type="button" disabled aria-disabled="true">관리자 로그인 후 이용</button>
          <small>인증 연결 전까지 실제 조작 권한은 열지 않습니다.</small>
        </aside>
      </div>
    </section>
  );
}
