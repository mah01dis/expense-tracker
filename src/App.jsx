import { useEffect, useMemo, useState } from "react";
import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import DateObject from "react-date-object";
import "./App.css";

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

// money format with separators
function formatMoney(value) {
  const n = Number(value || 0);
  return Number.isFinite(n) ? n.toLocaleString("fa-IR") : "۰";
}

// normalize amount (in case user pastes with separators)
function normalizeAmount(str) {
  if (str == null) return "";
  const s = String(str)
    .replaceAll("٬", "")
    .replaceAll(",", "")
    .replaceAll(" ", "")
    .trim();
  return s;
}

// build a DateObject set to first day of a given persian month
function firstDayOfMonth(dateObj) {
  if (!dateObj) return null;
  return new DateObject({
    calendar: persian,
    locale: persian_fa,
    year: dateObj.year,
    month: dateObj.month.number,
    day: 1,
  });
}

// get last day number of a persian month
function getMonthLastDay(year, monthNumber) {
  const d = new DateObject({
    calendar: persian,
    locale: persian_fa,
    year,
    month: monthNumber,
    day: 1,
  });

  // Most versions expose month.length; fallback tries add/subtract if available
  const len = d?.month?.length;
  if (Number.isFinite(len)) return len;

  // Fallback (in case month.length isn't available)
  try {
    const last = d.add(1, "month").subtract(1, "day");
    return last.day;
  } catch {
    // safe default (should rarely happen)
    return 30;
  }
}

// keep day number if possible; otherwise clamp to last day of that month
function makeDateInMonth({ year, monthNumber, desiredDay }) {
  const lastDay = getMonthLastDay(year, monthNumber);
  const safeDay = Math.min(Math.max(1, Number(desiredDay || 1)), lastDay);

  return new DateObject({
    calendar: persian,
    locale: persian_fa,
    year,
    month: monthNumber,
    day: safeDay,
  });
}

// summary by category (for a given monthKey)
function getMonthSummary(expenses, monthKey) {
  const filtered = expenses.filter((e) => e.month === monthKey);
  const map = {};
  filtered.forEach((e) => {
    const cat = (e.category || "").trim() || "بدون دسته";
    map[cat] = (map[cat] || 0) + Number(e.amount || 0);
  });
  return map;
}

/* ---------- App ---------- */

export default function App() {
  // "today" in Persian
  const today = useMemo(
    () => new DateObject({ calendar: persian, locale: persian_fa }),
    []
  );

  /* states */
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");

  // month being viewed (report month)
  const [selectedMonth, setSelectedMonth] = useState(firstDayOfMonth(today));

  // date used for adding new expense (default: today)
  const [dateObj, setDateObj] = useState(today);

  const [expenses, setExpenses] = useState([]);

  /* derived */
  const selectedMonthKey = useMemo(
    () => formatPersianMonth(selectedMonth),
    [selectedMonth]
  );

  const dateYMD = useMemo(() => formatPersianDate(dateObj), [dateObj]);

  /* load */
  useEffect(() => {
    const saved = localStorage.getItem("expenses");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setExpenses(parsed);
      } catch {
        // ignore
      }
    }
  }, []);

  /* save */
  useEffect(() => {
    localStorage.setItem("expenses", JSON.stringify(expenses));
  }, [expenses]);

  /*
    ✅ when selectedMonth changes:
    - dateObj should move into that month too
    - NOT defaulting to day 1
    - keep previous day number if possible, otherwise clamp to last day
  */
  useEffect(() => {
    if (!selectedMonth) return;

    const desiredDay = dateObj?.day ?? today.day;

    const newDate = makeDateInMonth({
      year: selectedMonth.year,
      monthNumber: selectedMonth.month.number,
      desiredDay,
    });

    setDateObj(newDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth]);

  /* add expense */
  function handleSubmit(e) {
    e.preventDefault();

    const cleanAmount = normalizeAmount(amount);
    if (!cleanAmount || !category.trim() || !dateObj) return;

    const monthKey = formatPersianMonth(dateObj);

    setExpenses((prev) => [
      ...prev,
      {
        id: Date.now(),
        amount: Number(cleanAmount),
        category: category.trim(),
        note: note.trim(),
        date: formatPersianDate(dateObj),
        month: monthKey,
      },
    ]);

    // reset inputs but keep the chosen date (better UX)
    setAmount("");
    setCategory("");
    setNote("");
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

  const totalMonth = useMemo(
    () => Object.values(summary).reduce((a, b) => a + b, 0),
    [summary]
  );

  const topCategory = useMemo(() => {
    const entries = Object.entries(summary);
    if (entries.length === 0) return null;
    return entries.reduce((best, current) =>
      current[1] > best[1] ? current : best
    );
  }, [summary]);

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
            ثبت هزینه جدید
            <span style={{ opacity: 0.7 }}> — تاریخ: </span>
            <span dir="ltr">{dateYMD}</span>
          </h2>

          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <DatePicker
                value={dateObj}
                onChange={(v) => {
                  if (!v) return;
                  setDateObj(v);

                  // ✅ sync report month with chosen date
                  setSelectedMonth(firstDayOfMonth(v));
                }}
                calendar={persian}
                locale={persian_fa}
                calendarPosition="bottom-right"
                inputClass="input"
                format="YYYY/MM/DD"
              />

              <input
                className="input"
                type="text"
                inputMode="numeric"
                placeholder="مبلغ (مثلاً ۷۲۰۰۰۰)"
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

              <button className="button" type="submit">
                ثبت
              </button>
            </div>
          </form>
        </section>

        {/* month selector */}
        <section className="card">
          <h2 style={{ fontSize: "1rem" }}>انتخاب ماه برای گزارش</h2>

          <DatePicker
            value={selectedMonth}
            onChange={(v) => {
              if (!v) return;
              setSelectedMonth(firstDayOfMonth(v));
            }}
            onlyMonthPicker
            calendar={persian}
            locale={persian_fa}
            inputClass="input"
            format="YYYY/MM"
            placeholder="انتخاب ماه..."
          />
        </section>

        {/* summary */}
        <section className="card">
          <h2 style={{ fontSize: "1rem" }}>
            خلاصه هزینه‌های ماه <span dir="ltr">({selectedMonthKey})</span>
          </h2>

          {monthExpenses.length === 0 ? (
            <p>برای این ماه هزینه‌ای ثبت نشده.</p>
          ) : (
            <>
              <p className="summary-highlight">
                جمع کل: <strong>{formatMoney(totalMonth)}</strong> تومان
              </p>

              {topCategory && (
                <p className="summary-highlight">
                  بیشترین خرج: <strong>{topCategory[0]}</strong> —{" "}
                  <strong>{formatMoney(topCategory[1])}</strong> تومان
                </p>
              )}

              <ul className="summary-list">
                {Object.entries(summary).map(([cat, total]) => (
                  <li key={cat}>
                    {cat}: {formatMoney(total)} تومان
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* list */}
        <section className="card">
          <h2 style={{ fontSize: "1rem" }}>
            لیست هزینه‌های همین ماه <span dir="ltr">({selectedMonthKey})</span>
          </h2>

          {monthExpenses.length === 0 ? (
            <p>چیزی برای نمایش نیست.</p>
          ) : (
            <ul className="expense-list">
              {monthExpenses.map((e) => (
                <li key={e.id} className="expense-item">
                  <div>
                    <strong>{formatMoney(e.amount)}</strong> تومان — {e.category}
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
