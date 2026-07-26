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
          <span className="eyebrow">AUTOMATED IP WORKFLOW</span>
          <h2 id="product-showcase-title">특허 후보가 권리화 자료로 바뀌는 과정</h2>
          <p>플랫폼의 핵심 작업 흐름을 자동 시연으로 확인할 수 있습니다.</p>
        </div>
        <span className="live-indicator"><i /> AUTO DEMO</span>
      </div>

      <div className="product-demo-frame" aria-label="자동 실행 중인 IP 플랫폼 미리보기">
        <div className="product-demo-frame__chrome">
          <span /><span /><span />
          <strong>KENHEELOGIC / IP WORKBENCH</strong>
          <em>AUTO PREVIEW</em>
        </div>
        <div className="product-demo-frame__viewport">
          <div className="product-demo-frame__locked" aria-hidden="true">
            {statusBar}
            {demo}
            {console}
          </div>
          <div className="product-demo-frame__veil">
            <span>자동 분석 흐름을 재생 중입니다</span>
            <small>조작 권한은 캔히로직 회원 체계에서 판별됩니다</small>
          </div>
        </div>
      </div>
    </section>
  );
}
