import { NAV_ITEMS } from "./data";

export default function Footer({ onNavClick }) {
  return (
    <footer className="bg-body-secondary text-dark border-top py-4 mt-auto">
      <div className="container">
        <div className="row g-4 small">
          <div className="col-md-5">
            <p className="fw-bold text-dark mb-1">Nén ảnh màu bằng K-Means RGB</p>
            <p className="text-secondary mb-0">
              Lượng tử hóa màu nhanh tham khảo Frackiewicz, Mandrella &amp; Palus (2019),{" "}
              <em>Symmetry</em>.
            </p>
          </div>
          <div className="col-md-3">
            <h2 className="h6 fw-bold text-dark">Điều hướng</h2>
            <ul className="list-unstyled mb-0">
              {NAV_ITEMS.map((item) => (
                <li className="mb-1" key={item.id}>
                  <a
                    className="link-dark text-decoration-none"
                    href={item.href}
                    onClick={(event) => onNavClick(event, item.id)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="col-md-4">
            <h2 className="h6 fw-bold text-dark">Giấy phép &amp; Tài liệu</h2>
            <p className="text-secondary mb-1">
              Phát hành theo <strong className="text-dark">MIT License</strong>.
            </p>
          </div>
        </div>

        <hr className="border-secondary-subtle my-3" />

        <div className="d-flex flex-column flex-sm-row justify-content-between small text-secondary gap-2">
          <span>© 2026 · MIT License</span>
          <span>Chạy cục bộ, không lưu trữ dữ liệu ảnh người dùng.</span>
        </div>
      </div>
    </footer>
  );
}
