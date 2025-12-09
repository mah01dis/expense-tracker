import { useState, useEffect } from "react";

// تابع کمکی برای خلاصه‌ی هزینه‌های ماه جاری
function getCurrentMonthSummary(expenses) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-based

  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);

  const currentMonthExpenses = expenses.filter((exp) => {
    const d = new Date(exp.date);
    return d >= start && d < end;
  });

  const totalsByCategory = {};

  currentMonthExpenses.forEach((exp) => {
    if (!totalsByCategory[exp.category]) {
      totalsByCategory[exp.category] = 0;
    }
    totalsByCategory[exp.category] += Number(exp.amount);
  });

  return totalsByCategory;
}

function App() {
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [note, setNote] = useState("");
  const [expenses, setExpenses] = useState([]);

  // بار اول که صفحه لود می‌شود، از localStorage بخوان
  useEffect(() => {
    const saved = localStorage.getItem("expenses");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setExpenses(parsed);
      } catch (e) {
        console.error("Error parsing expenses from localStorage", e);
      }
    }
  }, []);

  // ثبت هزینه جدید
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!amount || !category) return;

    const newExpense = {
      id: Date.now(),
      amount,
      category,
      date,
      note,
    };

    const updatedExpenses = [...expenses, newExpense];

    setExpenses(updatedExpenses);
    localStorage.setItem("expenses", JSON.stringify(updatedExpenses));

    setAmount("");
    setCategory("");
    setNote("");
    setDate(new Date().toISOString().slice(0, 10));
  };

  // حذف هزینه
  const handleDelete = (id) => {
    const updated = expenses.filter((exp) => exp.id !== id);
    setExpenses(updated);
    localStorage.setItem("expenses", JSON.stringify(updated));
  };

  const summary = getCurrentMonthSummary(expenses);

  // محاسبه جمع کل و بیشترین دسته
  const totalThisMonth = Object.values(summary).reduce(
    (sum, val) => sum + val,
    0
  );

  let topCategory = null;
  if (Object.keys(summary).length > 0) {
    topCategory = Object.entries(summary).reduce((best, current) =>
      current[1] > best[1] ? current : best
    ); // [category, amount]
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>مدیریت هزینه‌ها</h1>
        <p>ردگیری خرج‌های روزمره‌ات در طول ماه</p>
      </header>

      <main className="app-main">
        <section className="card">
          <h2>ثبت هزینه جدید</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <input
                type="number"
                className="input"
                placeholder="مبلغ (مثلاً ۱۵۰۰۰۰)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />

              <input
                type="text"
                className="input"
                placeholder="دسته (کافه، رفت‌وآمد، خرید...)"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />

              <input
                type="date"
                className="input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="form-row">
              <input
                type="text"
                className="input"
                placeholder="توضیح (اختیاری، مثل اسم کافه)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                style={{ flex: 1, minWidth: "200px" }}
              />
              <button className="button" type="submit">
                ثبت هزینه
              </button>
            </div>
          </form>
        </section>

        <section className="card">
          <h2>خلاصه هزینه‌های این ماه</h2>
          {Object.keys(summary).length === 0 ? (
            <p>برای این ماه هنوز هزینه‌ای ثبت نکرده‌ای.</p>
          ) : (
            <>
              <p className="summary-highlight">
                جمع کل این ماه: <strong>{totalThisMonth}</strong> تومان
              </p>
              {topCategory && (
                <p className="summary-highlight">
                  بیشترین خرجت در دسته{" "}
                  <strong>{topCategory[0]}</strong> بوده:{" "}
                  <strong>{topCategory[1]}</strong> تومان
                </p>
              )}
              <ul className="summary-list">
                {Object.entries(summary).map(([cat, total]) => (
                  <li key={cat}>
                    {cat}: {total} تومان
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card">
          <h2>لیست هزینه‌ها</h2>
          {expenses.length === 0 ? (
            <p>هنوز هیچ هزینه‌ای ثبت نشده.</p>
          ) : (
            <ul className="expense-list">
              {expenses.map((exp) => (
                <li key={exp.id} className="expense-item">
                  <div className="expense-main">
                    <span>
                      {exp.amount} تومان{" "}
                      {exp.note ? ` — ${exp.note}` : ""}
                    </span>
                    <span className="expense-meta">
                      {exp.date}
                      <span className="badge-category">
                        {exp.category}
                      </span>
                    </span>
                  </div>
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(exp.id)}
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
        نسخه‌ی اولیه اپ مدیریت هزینه — فقط روی مرورگر تو 🤍
      </footer>
    </div>
  );
}

export default App;
