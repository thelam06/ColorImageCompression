export default function Navbar({ page, onNavigate }) {
  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm">
      <div className="container-fluid px-4">
        <button
          className="navbar-brand btn btn-link text-decoration-none border-0"
          type="button"
          onClick={() => onNavigate("landing")}
        >
          Color Image Compression
        </button>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNavigation"
          aria-controls="mainNavigation"
          aria-expanded="false"
          aria-label="Mở điều hướng"
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className="collapse navbar-collapse" id="mainNavigation">
          <div className="navbar-nav ms-auto">
            <button
              className={`nav-link btn btn-link ${page === "landing" ? "active" : ""}`}
              type="button"
              onClick={() => onNavigate("landing")}
            >
              Giới thiệu
            </button>
            <button
              className={`nav-link btn btn-link ${page === "compress" ? "active" : ""}`}
              type="button"
              onClick={() => onNavigate("compress")}
            >
              Test nén ảnh
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
