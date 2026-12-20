import { useEffect, useState } from "react";

const NAV_ITEMS = [
  { id: "top", label: "Tổng quan", href: "#top" },
  { id: "presets", label: "Ảnh mẫu", href: "#presets" },
  { id: "features", label: "Tính năng", href: "#features" },
  { id: "pipeline", label: "Quy trình", href: "#pipeline" },
];

export default function Navbar({ page, onNavigate }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("top");

  useEffect(() => {
    if (page !== "landing" || !("IntersectionObserver" in window)) return undefined;

    const sections = NAV_ITEMS.map((item) => document.querySelector(item.href)).filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveNav(visible.target.id);
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: [0, 0.2, 0.5] }
    );
    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, [page]);

  const handleSectionClick = (event, id) => {
    event.preventDefault();
    setMenuOpen(false);

    if (page !== "landing") {
      onNavigate("landing");
      return;
    }

    setActiveNav(id);
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleBrandClick = (event) => {
    event.preventDefault();
    setMenuOpen(false);
    if (page !== "landing") {
      onNavigate("landing");
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <nav className="navbar navbar-expand-md bg-white border-bottom shadow-sm sticky-top py-2">
      <div className="container">
        <a
          className="navbar-brand fw-bold text-dark d-flex align-items-center gap-2"
          href="#top"
          onClick={handleBrandClick}
        >
          <span>Color Image Compression</span>
        </a>

        <button
          type="button"
          className="navbar-toggler"
          aria-label="Mở menu điều hướng"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className={`collapse navbar-collapse ${menuOpen ? "show" : ""}`}>
          <ul className="navbar-nav ms-auto align-items-md-center gap-md-1 my-2 my-md-0">
            {page === "landing" ? (
              NAV_ITEMS.map((item) => (
                <li className="nav-item" key={item.id}>
                  <a
                    href={item.href}
                    onClick={(event) => handleSectionClick(event, item.id)}
                    className={`nav-link rounded px-3 py-1 small ${
                      activeNav === item.id
                        ? "active fw-semibold text-success bg-success-subtle"
                        : "text-secondary"
                    }`}
                  >
                    {item.label}
                  </a>
                </li>
              ))
            ) : (
              <li className="nav-item ms-md-2 mt-2 mt-md-0">
                <button
                  type="button"
                  className="nav-link text-secondary"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate("landing");
                  }}
                >
                  Giới thiệu
                </button>
              </li>
            )}
            <li className="nav-item ms-md-2 mt-2 mt-md-0">
              <button
                type="button"
                className="btn btn-success btn-sm rounded-pill px-3 fw-semibold"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate(page === "landing" ? "compress" : "landing");
                }}
              >
                {page === "landing" ? "Thử nén ảnh" : "Về trang chủ"}
              </button>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}
