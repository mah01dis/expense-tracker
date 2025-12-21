import { useEffect, useMemo, useState } from "react";
import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import DateObject from "react-date-object";

/* ---------- helpers ---------- */

// yyyy/mm/dd
function formatPersianDate(dateObj) {
  return dateObj
    ? `${dateObj.year}/${String(dateObj.month.number).padStart(2, "0")}/${String(
        dateObj.day
      ).padStart(2, "0")}`
    : "";
}

// yyyy/mm
function formatPersianMonth(dateObj) {
  return dateObj
    ? `${dateObj.year}/${String(dateObj.month.number).padStart(2, "0")}`
    : "";
}

// summary by category
function getMonthSummary(expenses, monthKey) {
  const filtered = expenses.filter((e) => e.month === monthKey);
  const map = {};
  filtered.forEach((e) => {
    map[e.category] = (map[e.category] || 0) + Number(e.amount);
  });
  return map;
}

/* ---------- App ---------- */

export default function App() {
  /* current persian date */
  const today = new DateObject({ calendar: persian, locale: persian_fa });

  /* states */
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [dateObj, setDateObj] = useState(today);
  const [selectedMonth, setSelectedMonth] = useState(today);
  const [expenses, setExpenses] = useState([]);

  /* derived */
  const dateYMD = formatPersianDate(dateObj);
  const selectedMonthKey = formatPersianMonth(selectedMonth);

  /* load */
  useEffect(() => {
    const saved = localStorage.getItem("expenses");
    if (saved) {
      try {
        setExpenses(JSON.parse(saved));
      } catch {}
    }
  }, []);

  /* save */
  useEffect(() => {
    localStorage.setItem("expenses", JSON.stringify(expenses));
  }, [expenses]);

  /* add expense */
  function handleSubmit(e) {
    e.preventDefault();
    if (!amount || !category) return;

    setExpenses((prev) => [
      ...prev,
      {
        id: Date.now(),
        amount,
        category,
        note,
        date: dateYMD,
        month: formatPersianMonth(dateObj),
      },
    ]);

    setAmount("");
    setCategory("");
    setNote("");
    setDateObj(today);
  }

  /* delete */
  function handleDelete(id) {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  /* month data */
  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.month === selectedMonthKey),
    [expenses, selectedMonthKey]
  );

  const summary = useMemo(
    () => getMonthSummary(expenses, selectedMonthKey),
    [expenses, selectedMonthKey]
  );

  const totalMonth = Object.values(summary).reduce((a, b) => a + b, 0);

  const topCategory =
    Object.entries(summary).length > 0
      ? Object.entries(summary).reduce((a, b) => (b[1] > a[1] ? b : a))
      : null;

  /* ---------- UI ---------- */

  return (
    <div className="app">
      <header className="app-header">
        <h1>مدیریت هزینه‌ها</h1>
        <p>ردگیری خرج‌های روزمره به تفکیک ماه</p>
      </header>

      <main className="app-main">
        {/* add expense */}
        <section className="card">
          <h2 style={{ fontSize: "1rem", opacity: 0.95 }}>
            ثبت هزینه جدید —{" "}
            <span dir="ltr">{selectedMonthKey}</span>
          </h2>

          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <DatePicker
                value={dateObj}
                onChange={setDateObj}
                calendar={persian}
                locale={persian_fa}
                calendarPosition="bottom-right"
                inputClass="input"
              />

              <input
                className="input"
                type="number"
                placeholder="مبلغ"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />

              <input
                className="input"
                placeholder="دسته (کافه، خرید...)"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>

            <div className="form-row">
              <input
                className="input"
                placeholder="توضیح (اختیاری)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                style={{ flex: 1 }}
              />

              <button className="button">ثبت</button>
            </div>
          </form>
        </section>

        {/* month selector */}
        <section className="card">
          <h2 style={{ fontSize: "1rem" }}>انتخاب ماه برای گزارش</h2>

          <DatePicker
            value={selectedMonth}
            onChange={setSelectedMonth}
            onlyMonthPicker
            calendar={persian}
            locale={persian_fa}
            inputClass="input"
          />
        </section>

        {/* summary */}
        <section className="card">
          <h2 style={{ fontSize: "1rem" }}>
            خلاصه هزینه‌های ماه{" "}
            <span dir="ltr">({selectedMonthKey})</span>
          </h2>

          {monthExpenses.length === 0 ? (
            <p>برای این ماه هزینه‌ای ثبت نشده.</p>
          ) : (
            <>
              <p className="summary-highlight">
                جمع کل: <strong>{totalMonth}</strong> تومان
              </p>

              {topCategory && (
                <p className="summary-highlight">
                  بیشترین خرج: <strong>{topCategory[0]}</strong> —{" "}
                  <strong>{topCategory[1]}</strong> تومان
                </p>
              )}
            </>
          )}
        </section>

        {/* list */}
        <section className="card">
          <h2 style={{ fontSize: "1rem" }}>لیست هزینه‌ها</h2>

          {monthExpenses.length === 0 ? (
            <p>چیزی برای نمایش نیست.</p>
          ) : (
            <ul className="expense-list">
              {monthExpenses.map((e) => (
                <li key={e.id} className="expense-item">
                  <div>
                    <strong>{e.amount}</strong> تومان — {e.category}
                    {e.note && <span> ({e.note})</span>}
                    <div className="expense-meta" dir="ltr">
                      {e.date}
                    </div>
                  </div>

                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(e.id)}
                  >
                    حذف
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <footer className="app-footer">
        ساخته شده با ❤️ — فقط روی مرورگر شما
      </footer>
    </div>
  );
}
