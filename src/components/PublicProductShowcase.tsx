import { useEffect, useRef, type ReactNode } from "react";

interface PublicProductShowcaseProps {
  statusBar: ReactNode;
  demo: ReactNode;
  console: ReactNode;
  overlays: ReactNode;
  unrestricted?: boolean;
}

export function PublicProductShowcase({ statusBar, demo, console, overlays, unrestricted = false }: PublicProductShowcaseProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const automaticPreviewUrl = typeof window === "undefined"
    ? "?embeddedDemo=1"
    : `${window.location.pathname}?embeddedDemo=1`;

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || unrestricted) return;
    iframe.setAttribute("inert", "");
    iframe.tabIndex = -1;
    iframe.blur();
    return () => iframe.removeAttribute("inert");
  }, [unrestricted]);

  useEffect(() => {
    if (unrestricted) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    const preserveLandingScroll = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      if (event.data?.type !== "kenheelogic:demo-will-update") return;

      const landingScrollY = window.scrollY;
      const restore = () => {
        if (Math.abs(window.scrollY - landingScrollY) > 1) {
          window.scrollTo({ top: landingScrollY, left: window.scrollX, behavior: "instant" });
        }
      };

      window.requestAnimationFrame(() => {
        restore();
        window.requestAnimationFrame(restore);
      });
      window.setTimeout(restore, 80);
      window.setTimeout(restore, 220);
    };

    window.addEventListener("message", preserveLandingScroll);
    return () => window.removeEventListener("message", preserveLandingScroll);
  }, [unrestricted]);

  const returnToKenheelogic = () => {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    window.location.assign("https://kenheelogic.com");
  };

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

      <div className={`product-showcase__experience${unrestricted ? " is-unrestricted" : ""}`}>
        <div className={unrestricted ? "product-live-workbench" : "product-demo-frame"} aria-label={unrestricted ? "작동 가능한 IP 플랫폼" : "자동 실행 중인 IP 플랫폼 미리보기"}>
          {!unrestricted && (
            <div className="product-demo-frame__chrome">
              <span /><span /><span />
              <strong>KENHEELOGIC / IP WORKBENCH</strong>
              <em>AUTO PREVIEW</em>
            </div>
          )}
          <div className={unrestricted ? "product-live-workbench__viewport" : "product-demo-frame__viewport"}>
            {unrestricted ? (
              <>
                <div className="product-demo-frame__locked">
                  {statusBar}
                  {demo}
                  {console}
                </div>
                {overlays}
              </>
            ) : (
              <>
                <iframe
                  ref={iframeRef}
                  className="product-demo-frame__iframe"
                  src={automaticPreviewUrl}
                  title="자동 실행 중인 IP 플랫폼 미리보기"
                  tabIndex={-1}
                  aria-hidden="true"
                  onLoad={(event) => {
                    event.currentTarget.setAttribute("inert", "");
                    event.currentTarget.blur();
                  }}
                />
                <div className="product-demo-frame__shield" aria-hidden="true" />
              </>
            )}
          </div>
        </div>

        {!unrestricted && (
          <aside className="product-premium-card" aria-label="프리미엄 회원 전용 공간">
            <h3>프리미엄 회원<br />전용 공간</h3>
            <button type="button" onClick={returnToKenheelogic}>
              ← 이전 화면으로 돌아가기
            </button>
          </aside>
        )}
      </div>
    </section>
  );
}
