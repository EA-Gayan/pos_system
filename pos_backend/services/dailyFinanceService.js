const Order = require("../models/orderModel");
const Expenses = require("../models/expensesModel");

const pad2 = (n) => String(n).padStart(2, "0");
const toDateKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

// Server's local timezone offset for MongoDB (e.g. "+05:30")
const localTzString = () => {
  const offsetMin = -new Date().getTimezoneOffset();
  const sign = offsetMin >= 0 ? "+" : "-";
  return `${sign}${pad2(Math.floor(Math.abs(offsetMin) / 60))}:${pad2(Math.abs(offsetMin) % 60)}`;
};

/**
 * Income (orders' total payable) and expenses for every day in
 * [startDate, endDate], in local calendar days. Shared by the monthly
 * trend chart and the monthly profit & loss report.
 * Returns [{ date: "YYYY-MM-DD", income, expenses, profit }]
 */
const getDailyFinance = async (startDate, endDate) => {
  const timezone = localTzString();

  const [earningsData, expensesData] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          $or: [
            { orderDate: { $gte: startDate, $lte: endDate } },
            { createdAt: { $gte: startDate, $lte: endDate } },
          ],
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: { $ifNull: ["$orderDate", "$createdAt"] },
              timezone,
              onNull: "unknown",
            },
          },
          income: { $sum: "$bills.totalPayable" },
        },
      },
    ]),
    Expenses.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone } },
          expenses: { $sum: "$amount" },
        },
      },
    ]),
  ]);

  const incomeByDay = new Map(earningsData.map((e) => [e._id, e.income || 0]));
  const expensesByDay = new Map(expensesData.map((e) => [e._id, e.expenses || 0]));

  const days = [];
  for (
    let d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    d <= endDate;
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
  ) {
    const date = toDateKey(d);
    const income = incomeByDay.get(date) || 0;
    const expenses = expensesByDay.get(date) || 0;
    days.push({ date, income, expenses, profit: income - expenses });
  }
  return days;
};

// First and last moment of a month. `month` is "YYYY-MM"; defaults to the current month.
const getMonthRange = (month) => {
  const now = new Date();
  let y = now.getFullYear();
  let m = now.getMonth();
  if (typeof month === "string" && /^\d{4}-\d{2}$/.test(month)) {
    [y, m] = month.split("-").map(Number);
    m -= 1;
  }
  return {
    month: `${y}-${pad2(m + 1)}`,
    startDate: new Date(y, m, 1),
    endDate: new Date(y, m + 1, 0, 23, 59, 59, 999),
  };
};

module.exports = { getDailyFinance, getMonthRange, toDateKey };
