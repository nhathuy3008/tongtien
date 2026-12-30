
import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Search, Truck, FileText, CalendarDays, Package,
  ChevronDown, ChevronUp, AlertCircle, RefreshCw,
  ArrowDownToLine, ArrowUpFromLine, Wrench, Printer
} from "lucide-react";
import "./style.css";

const norm = s => s.replace(/[\s.-]/g, "").toUpperCase();

const money = v =>
  Number.isFinite(Number(v))
    ? new Intl.NumberFormat("vi-VN").format(Number(v)) + " đ"
    : (v ?? "—");

const dateFmt = v => {
  if (!v) return "—";

  // API trả ngày dạng YYYYMMDD
  if (/^\d{8}$/.test(String(v))) {
    return `${v.slice(6, 8)}/${v.slice(4, 6)}/${v.slice(0, 4)}`;
  }

  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : new Intl.DateTimeFormat("vi-VN").format(d);
};

const SECTIONS = [
  {
    key: "nhapKho",
    title: "Phiếu nhập kho",
    icon: ArrowDownToLine,
    color: "blue"
  },
  {
    key: "xuatKho",
    title: "Phiếu xuất kho",
    icon: ArrowUpFromLine,
    color: "orange"
  },
  {
    key: "nhapDichVu",
    title: "Phiếu nhập dịch vụ",
    icon: Wrench,
    color: "green"
  }
];

function App() {
  const [plate, setPlate] = useState("");
  const [searched, setSearched] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState({});
  const [selectedRO, setSelectedRO] = useState("");

  const records = data
    ? SECTIONS.reduce((all, section) => {
        all[section.key] = Array.isArray(data[section.key])
          ? data[section.key]
          : [];
        return all;
      }, {})
    : {};

  // Gom tất cả số RO từ phiếu nhập kho, xuất kho và nhập dịch vụ.
  const roOptions = useMemo(() => {
    if (!data) return [];

    const seen = new Set();
    const result = [];

    SECTIONS.forEach(section => {
      const list = Array.isArray(data[section.key]) ? data[section.key] : [];
      list.forEach(item => {
        const ro = String(item.soRO || "").trim();
        if (ro && !seen.has(ro)) {
          seen.add(ro);
          result.push(ro);
        }
      });
    });

    return result;
  }, [data]);

  // Khi chưa chọn thủ công, tự chọn RO đầu tiên tìm thấy.
  const activeRO = roOptions.includes(selectedRO)
    ? selectedRO
    : (roOptions[0] || "");

  // Chỉ giữ phiếu thuộc RO đang chọn.
  const filteredRecords = useMemo(() => {
    if (!data) return {};

    return SECTIONS.reduce((result, section) => {
      const list = Array.isArray(data[section.key]) ? data[section.key] : [];
      result[section.key] = activeRO
        ? list.filter(item => String(item.soRO || "").trim() === activeRO)
        : list;
      return result;
    }, {});
  }, [data, activeRO]);

  const totalCount = SECTIONS.reduce(
    (sum, section) => sum + (filteredRecords[section.key]?.length || 0),
    0
  );

  const totalsBySection = SECTIONS.reduce((result, section) => {
    const list = filteredRecords[section.key] || [];
    result[section.key] = list.reduce(
      (sum, item) => sum + (Number(item.tongTien) || 0),
      0
    );
    return result;
  }, {});

  const totalMoney = SECTIONS.reduce(
    (sum, section) => sum + (totalsBySection[section.key] || 0),
    0
  );

  async function search(e) {
    e.preventDefault();

    const p = norm(plate);

    if (!p) {
      setError("Vui lòng nhập biển số xe.");
      return;
    }

    setLoading(true);
    setError("");
    setData(null);
    setExpanded({});
    setSelectedRO("");
    setSearched(p);

    try {
      const r = await fetch(`https://tongtien-3.onrender.com/api/xe/${encodeURIComponent(p)}/phieu-kho`,
        { headers: { Accept: "application/json" } }
      );

      const d = await r.json().catch(() => ({}));

      if (!r.ok) {
        throw new Error(
          d.message || `Tra cứu thất bại (${r.status})`
        );
      }

      setData(d);

      const count = SECTIONS.reduce(
        (sum, section) =>
          sum + (Array.isArray(d[section.key])
            ? d[section.key].length
            : 0),
        0
      );

      if (!count) {
        setError("Không tìm thấy dữ liệu phiếu kho cho biển số này.");
      }
    } catch (x) {
      setError(x.message || "Có lỗi khi tra cứu.");
    } finally {
      setLoading(false);
    }
  }

  function toggle(key) {
    setExpanded(v => ({
      ...v,
      [key]: !v[key]
    }));
  }

  function renderSection(section) {
    const list = filteredRecords[section.key] || [];
    const Icon = section.icon;

    return (
      <section className="records-section" key={section.key}>
        <div className="heading">
          <div>
            <label>{section.title.toUpperCase()}</label>
            <h2>
              {section.title}
            </h2>
          </div>
          <span>{list.length} phiếu</span>
        </div>

        {list.length === 0 ? (
          <div className="empty-section">
            Không có dữ liệu {section.title.toLowerCase()}.
          </div>
        ) : (
          <div className="records">
            {list.map((r, i) => {
              const ds = Array.isArray(r.chiTiet)
                ? r.chiTiet
                : [];

              const id = `${section.key}-${i}`;
              const open = !!expanded[id];

              return (
                <article key={r.khoa || r.soChungTu || id}>
                  <button
                    type="button"
                    className="record"
                    onClick={() => toggle(id)}
                  >
                    <Icon />

                    <div className="rmain">
                      <b>{r.soChungTu || "Chưa có số chứng từ"}</b>

                      <small>
                        <span>
                          <CalendarDays size={14} />
                          {dateFmt(r.ngayChungTu)}
                        </span>

                        <span>
                          {r.doiTuong || "Chưa có đối tượng"}
                        </span>

                        {r.soRO && (
                          <span>RO: {r.soRO}</span>
                        )}
                      </small>

                      {r.dienGiai && (
                        <small>{r.dienGiai}</small>
                      )}
                    </div>

                    <div className="amount">
                      <small>TỔNG TIỀN</small>
                      <b>{money(r.tongTien)}</b>
                    </div>

                    {open
                      ? <ChevronUp />
                      : <ChevronDown />
                    }
                  </button>

                  <div className={`details ${open ? "details-open" : "details-closed"}`}>
                      <b>CHI TIẾT PHỤ TÙNG ({ds.length} dòng)</b>

                      <div className="tablewrap">
                        <table>
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Mã hàng</th>
                              <th>Tên phụ tùng / dịch vụ</th>
                              <th>Kho</th>
                              <th>ĐVT</th>
                              <th>Số lượng</th>
                              <th>Đơn giá</th>
                              <th>Thành tiền</th>
                            </tr>
                          </thead>

                          <tbody>
                            {ds.map((d, j) => (
                              <tr key={d.khoa || j}>
                                <td>{j + 1}</td>
                                <td>{d.ma || "—"}</td>
                                <td>{d.ten || "—"}</td>
                                <td>{d.kho || "—"}</td>
                                <td>{d.donViTinh || "—"}</td>
                                <td>{d.soLuong ?? "—"}</td>
                                <td>{money(d.donGia)}</td>
                                <td>{money(d.thanhTien)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {!ds.length && (
                        <p>Phiếu này không có dữ liệu chi tiết.</p>
                      )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="shell">
      <header>
        <div className="logo"><Truck /></div>

        <div>
          <b>CARSOFT LOOKUP</b>
          <small>HỆ THỐNG TRA CỨU PHIẾU KHO</small>
        </div>

        <span className="status">● API LOOKUP</span>
      </header>

      <main>
        <section className="hero">
          <label>TRA CỨU DỮ LIỆU XE</label>
          <h1>Lịch sử phiếu kho</h1>

          <p>
            Tra cứu lịch sử nhập kho, xuất kho và nhập dịch vụ theo biển số.
          </p>

          <form onSubmit={search}>
            <strong>BIỂN SỐ XE</strong>

            <div className="searchrow">
              <div className="field">
                <Truck size={20} />

                <input
                  value={plate}
                  onChange={e => setPlate(e.target.value)}
                  placeholder="Ví dụ: 71A1 00074"
                />
              </div>

              <button disabled={loading}>
                {loading
                  ? <RefreshCw className="spin" />
                  : <Search />
                }

                {loading ? "ĐANG TRA CỨU" : "TRA CỨU"}
              </button>
            </div>

            <small>
              Có thể nhập biển số có hoặc không có dấu cách, dấu chấm.
            </small>
          </form>
        </section>

        {error && (
          <div className="error">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {data && !loading && (
          <>
            <section className="records-section ro-picker">
              <div className="heading">
                <div>
                  <label>CHỌN LỆNH SỬA CHỮA</label>
                  <h2>Các RO của xe</h2>
                </div>
                <div className="ro-actions">
                  <span>{roOptions.length} RO</span>
                  <button
                    type="button"
                    className="print-button no-print"
                    onClick={() => window.print()}
                    disabled={!totalCount}
                  >
                    <Printer size={17} />
                    IN PHIẾU RO
                  </button>
                </div>
              </div>

              {roOptions.length > 0 ? (
                <div className="ro-select-wrap">
                  <select
                    value={activeRO}
                    onChange={e => {
                      setSelectedRO(e.target.value);
                      setExpanded({});
                    }}
                    aria-label="Chọn số RO"
                  >
                    {roOptions.map(ro => (
                      <option key={ro} value={ro}>{ro}</option>
                    ))}
                  </select>
                  <small>
                    Đang xem dữ liệu của RO được chọn. Các RO khác không được cộng vào chi phí.
                  </small>
                </div>
              ) : (
                <div className="empty-section">
                  Các phiếu của xe chưa có số RO để lựa chọn. Hệ thống đang hiển thị toàn bộ phiếu tìm được.
                </div>
              )}
            </section>

            <div className="print-heading">
              <h1>PHIẾU TỔNG HỢP LỊCH SỬ SỬA CHỮA</h1>
              <p>Biển số: <b>{searched}</b>　|　RO: <b>{activeRO || "Chưa có RO"}</b></p>
              <p>Ngày in: {new Intl.DateTimeFormat("vi-VN", { dateStyle: "short" }).format(new Date())}</p>
              <p className="print-summary">
                Nhập kho: {money(totalsBySection.nhapKho || 0)}　|　
                Xuất kho: {money(totalsBySection.xuatKho || 0)}　|　
                Dịch vụ: {money(totalsBySection.nhapDichVu || 0)}　|　
                <b>Tổng: {money(totalMoney)}</b>
              </p>
            </div>

            <section className="print-simple">
              <div className="print-simple-title">
                <h2>CHI TIẾT XUẤT KHO VÀ MUA DỊCH VỤ</h2>
                <p>Biển số: <b>{searched}</b>　|　RO: <b>{activeRO || "Chưa có RO"}</b></p>
              </div>

              {["xuatKho", "nhapDichVu"].map(key => {
                const list = filteredRecords[key] || [];
                const rows = list.flatMap(record =>
                  (Array.isArray(record.chiTiet) ? record.chiTiet : []).map((item, itemIndex) => ({
                    ...item,
                    _rowKey: `${record.khoa || record.soChungTu || "record"}-${item.khoa || itemIndex}`
                  }))
                );
                return (
                  <div className="print-simple-group" key={key}>
                    <h3>{key === "xuatKho" ? "NỘI DUNG XUẤT KHO" : "NỘI DUNG MUA DỊCH VỤ"}</h3>
                    {rows.length ? (
                      <table>
                        <thead>
                          <tr>
                            <th>Nội dung</th>
                            <th>Số lượng</th>
                            <th>Thành tiền</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map(item => (
                            <tr key={item._rowKey}>
                              <td>{item.ten || item.ma || "—"}</td>
                              <td>{item.soLuong ?? "—"} {item.donViTinh || ""}</td>
                              <td>{money(item.thanhTien)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="print-simple-empty">Không có dữ liệu.</p>
                    )}
                  </div>
                );
              })}

              <div className="print-simple-total">
                <span>TỔNG TIỀN</span>
                <b>{money((totalsBySection.xuatKho || 0) + (totalsBySection.nhapDichVu || 0))}</b>
              </div>
            </section>

            <section className="stats">
              <div>
                <span>SỐ PHIẾU CỦA RO</span>
                <b>{totalCount}</b>
              </div>

              <div>
                <span>TỔNG TIỀN RO ĐANG CHỌN</span>
                <b>{money(totalMoney)}</b>
              </div>

              <div>
                <span>BIỂN SỐ ĐÃ TRA CỨU</span>
                <b>{searched}</b>
              </div>
            </section>

            <section className="records-section ro-cost-breakdown">
              <div className="heading">
                <div>
                  <label>CHI TIẾT CHI PHÍ</label>
                  <h2>{activeRO ? `Tổng hợp ${activeRO}` : "Tổng hợp chi phí"}</h2>
                </div>
              </div>
              <div className="ro-cost-grid">
                {SECTIONS.map(section => (
                  <div key={section.key}>
                    <span>{section.title}</span>
                    <b>{money(totalsBySection[section.key] || 0)}</b>
                  </div>
                ))}
              </div>
            </section>

            {SECTIONS.map(renderSection)}

            {Array.isArray(data.canKiemTra) &&
              data.canKiemTra.length > 0 && (
                <section className="records-section">
                  <div className="heading">
                    <div>
                      <label>DỮ LIỆU CẦN KIỂM TRA</label>
                      <h2>Cần kiểm tra</h2>
                    </div>
                    <span>{data.canKiemTra.length} mục</span>
                  </div>

                  <div className="empty-section">
                    API có {data.canKiemTra.length} mục cần kiểm tra.
                    Chưa hiển thị chi tiết vì cần xác định cấu trúc
                    của các mục này.
                  </div>
                </section>
              )}
          </>
        )}

        {!searched && (
          <div className="empty">
            <Search size={28} />
            <b>Bắt đầu tra cứu</b>
            <p>
              Nhập biển số xe ở phía trên để xem lịch sử phiếu kho.
            </p>
          </div>
        )}
      </main>

      <footer>
        CARSOFT LOOKUP · Tra cứu phiếu kho nội bộ
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
