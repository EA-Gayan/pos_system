const ExcelJS = require("exceljs");

const MONEY = '"Rs. "#,##0.00;[Red]-"Rs. "#,##0.00';
const HEADER_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2937" } };
const TOTAL_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDE68A" } };
const THIN = { style: "thin", color: { argb: "FFD1D5DB" } };
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN };

const styleHeader = (row) => {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.border = BORDER;
    cell.alignment = { vertical: "middle", horizontal: "center" };
  });
  row.height = 20;
};

const styleTotal = (row) => {
  row.font = { bold: true };
  row.eachCell((cell) => {
    cell.fill = TOTAL_FILL;
    cell.border = BORDER;
  });
};

const addTitle = (sheet, title, subtitle, width) => {
  sheet.mergeCells(1, 1, 1, width);
  sheet.getCell(1, 1).value = title;
  sheet.getCell(1, 1).font = { bold: true, size: 14 };
  sheet.mergeCells(2, 1, 2, width);
  sheet.getCell(2, 1).value = subtitle;
  sheet.getCell(2, 1).font = { italic: true, color: { argb: "FF6B7280" } };
  sheet.addRow([]);
};

/**
 * Monthly profit & loss workbook.
 *  Sheet 1 "Profit & Loss": one row per day — income, expenses, net profit — plus totals
 *  Sheet 2 "Expense Breakdown": expenses grouped by category for the month
 *
 * @param {string} monthLabel e.g. "December 2026"
 * @param {Array<{date, income, expenses, profit}>} days
 * @param {Array<{description, descriptionSi, total, count}>} expenseBreakdown
 */
const generateProfitReportService = async (monthLabel, days, expenseBreakdown) => {
  const workbook = new ExcelJS.Workbook();
  workbook.created = new Date();

  const totals = days.reduce(
    (acc, d) => ({
      income: acc.income + d.income,
      expenses: acc.expenses + d.expenses,
      profit: acc.profit + d.profit,
    }),
    { income: 0, expenses: 0, profit: 0 }
  );

  /* ---------------- Sheet 1: daily profit & loss ---------------- */
  const pl = workbook.addWorksheet("Profit & Loss", {
    views: [{ state: "frozen", ySplit: 4 }],
  });
  pl.columns = [
    { key: "date", width: 14 },
    { key: "day", width: 12 },
    { key: "income", width: 18 },
    { key: "expenses", width: 18 },
    { key: "profit", width: 18 },
  ];
  addTitle(
    pl,
    `Monthly Profit & Loss — ${monthLabel}`,
    `Generated ${new Date().toLocaleString("en-GB")}`,
    5
  );

  styleHeader(pl.addRow(["Date", "Day", "Income", "Expenses", "Net Profit"]));

  for (const d of days) {
    const [y, m, dd] = d.date.split("-").map(Number);
    const dt = new Date(y, m - 1, dd);
    const row = pl.addRow({
      date: d.date,
      day: dt.toLocaleDateString("en-US", { weekday: "short" }),
      income: d.income,
      expenses: d.expenses,
      profit: d.profit,
    });
    row.eachCell((cell) => (cell.border = BORDER));
    // Grey out days with no activity
    if (!d.income && !d.expenses) row.font = { color: { argb: "FF9CA3AF" } };
  }

  styleTotal(pl.addRow(["Total", "", totals.income, totals.expenses, totals.profit]));
  ["C", "D", "E"].forEach((col) => (pl.getColumn(col).numFmt = MONEY));

  // Summary block
  const activeDays = days.filter((d) => d.income || d.expenses).length;
  const bestDay = days.reduce((best, d) => (d.income > (best?.income || 0) ? d : best), null);
  const margin = totals.income ? (totals.profit / totals.income) * 100 : 0;
  pl.addRow([]);
  const summary = [
    ["Total Income", totals.income],
    ["Total Expenses", totals.expenses],
    ["Net Profit", totals.profit],
    ["Profit Margin", `${margin.toFixed(1)}%`],
    ["Days with activity", activeDays],
    ["Avg. Daily Income", activeDays ? totals.income / activeDays : 0],
    ["Best Sales Day", bestDay ? `${bestDay.date} (Rs. ${bestDay.income.toLocaleString()})` : "—"],
  ];
  for (const [label, value] of summary) {
    const row = pl.addRow([label, "", value]);
    pl.mergeCells(row.number, 1, row.number, 2);
    row.getCell(1).font = { bold: true };
    if (typeof value === "number" && label !== "Days with activity") {
      row.getCell(3).numFmt = MONEY;
    }
  }

  /* ---------------- Sheet 2: expense breakdown ---------------- */
  const eb = workbook.addWorksheet("Expense Breakdown", {
    views: [{ state: "frozen", ySplit: 4 }],
  });
  eb.columns = [
    { key: "description", width: 30 },
    { key: "descriptionSi", width: 26 },
    { key: "count", width: 10 },
    { key: "total", width: 18 },
    { key: "share", width: 12 },
  ];
  addTitle(eb, `Expense Breakdown — ${monthLabel}`, "Grouped by category, highest first", 5);
  styleHeader(eb.addRow(["Category", "Sinhala", "Entries", "Total", "% of Expenses"]));

  for (const e of expenseBreakdown) {
    const row = eb.addRow({
      description: e.description,
      descriptionSi: e.descriptionSi || "",
      count: e.count,
      total: e.total,
      share: totals.expenses ? e.total / totals.expenses : 0,
    });
    row.eachCell((cell) => (cell.border = BORDER));
  }
  styleTotal(
    eb.addRow([
      "Total",
      "",
      expenseBreakdown.reduce((n, e) => n + e.count, 0),
      totals.expenses,
      totals.expenses ? 1 : 0,
    ])
  );
  eb.getColumn("total").numFmt = MONEY;
  eb.getColumn("share").numFmt = "0.0%";

  return workbook.xlsx.writeBuffer();
};

module.exports = generateProfitReportService;
