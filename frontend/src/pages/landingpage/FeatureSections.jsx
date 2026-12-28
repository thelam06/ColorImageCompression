import { useEffect, useRef, useState } from "react";
import { FEATURE_BANDS } from "./data";

export default function FeatureSections() {
  const [visibleBands, setVisibleBands] = useState({ 0: true, 1: true, 2: true });
  const bandRefs = useRef([]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!("IntersectionObserver" in window)) return undefined;

    let bandObserver;
    if (!prefersReduced) {
      bandObserver = new IntersectionObserver(
        (entries) => {
          setVisibleBands((prev) => {
            const next = { ...prev };
            for (const entry of entries) {
              const idx = Number(entry.target.getAttribute("data-band-index"));
              if (!Number.isNaN(idx) && entry.isIntersecting) {
                next[idx] = true;
              }
            }
            return next;
          });
        },
        { threshold: 0.2 }
      );
      bandRefs.current.forEach((el) => {
        if (el) bandObserver.observe(el);
      });
    }

    return () => {
      if (bandObserver) bandObserver.disconnect();
    };
  }, []);

  return (
    <section id="features" className="bg-white border-top border-bottom">
      {FEATURE_BANDS.map((band, idx) => {
        const isVisible = Boolean(visibleBands[idx]);
        const borderAccent =
          band.accent === "success"
            ? "border-success"
            : band.accent === "primary"
              ? "border-primary"
              : "border-secondary";

        return (
          <div
            key={band.id}
            id={band.id}
            data-band-index={idx}
            ref={(el) => {
              bandRefs.current[idx] = el;
            }}
            className={`container py-5 ${idx > 0 ? "border-top" : ""} ${
              isVisible ? "opacity-100" : "opacity-75"
            }`}
          >
            <div className="row align-items-center g-4 g-lg-5 py-lg-2">
              <div className={`col-lg-6 ${band.reverse ? "order-lg-2" : "order-lg-1"}`}>
                <span className="badge text-bg-light border text-dark mb-2">{band.eyebrow}</span>
                <h2 className="h3 fw-bold mb-3">{band.question}</h2>
                <p className="text-secondary mb-3">{band.description}</p>
                <ul className="list-unstyled small text-secondary mb-0">
                  {band.points.map((pt) => (
                    <li className="mb-2" key={pt}>
                      <span className="text-success fw-semibold me-2">·</span>
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`col-lg-6 ${band.reverse ? "order-lg-1" : "order-lg-2"}`}>
                <div
                  className={`card border border-start border-3 ${borderAccent} bg-body-tertiary shadow-sm rounded-3`}
                >
                  <div className="card-body p-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h3 className="h6 fw-bold mb-0">{band.panelTitle}</h3>
                      <span className="badge bg-white border text-dark">{band.panelBadge}</span>
                    </div>
                    <div className="d-flex flex-column gap-2 small">
                      {band.panelMetrics.map((metric) => (
                        <div
                          key={metric.label}
                          className="d-flex justify-content-between align-items-center bg-white border rounded px-3 py-2"
                        >
                          <span className="text-secondary">{metric.label}</span>
                          <span className="fw-semibold text-dark">{metric.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
