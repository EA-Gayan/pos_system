import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { enqueueSnackbar } from "notistack";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getMonthlyData, getWeeklyData } from "../../https";
import FullScreenLoader from "../shared/FullScreenLoader";
import { useTheme } from "../../context/ThemeContext";
import { RiMoneyDollarCircleLine } from "react-icons/ri";
import { FaArrowTrendUp } from "react-icons/fa6";

const localToday = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
};

// "01 Dec" style label for a YYYY-MM-DD date (monthly view)
const monthDayLabel = (dateStr, today) => {
  if (dateStr === today) return "Today";
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
};

/**
 * Income vs expenses line chart.
 *  period="week"  — Mon–Sun of the current week
 *  period="month" — every day of the current calendar month
 */
const WeeklyFinanceChart = ({ period = "week" }) => {
  const isMonth = period === "month";
  const { isDark } = useTheme();
  const chartColors = isDark
    ? { grid: "#2c2c2c", axis: "#3d3d3d", tick: "#9ca3af", dotRing: "#ffffff" }
    : { grid: "#e5e7eb", axis: "#d1d5db", tick: "#6b7280", dotRing: "#ffffff" };
  const {
    data: resData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: [isMonth ? "monthlyFinance" : "weeklyOrders"],
    queryFn: isMonth ? () => getMonthlyData() : getWeeklyData,
    keepPreviousData: true,
    onError: () => {
      enqueueSnackbar(`Failed to fetch ${isMonth ? "monthly" : "weekly"} financial data`, {
        variant: "error",
      });
    },
  });

  const payload = resData?.data?.data;
  const rawData = useMemo(() => {
    if (!isMonth) return payload || [];
    const today = localToday();
    return (payload?.days || []).map((d) => ({
      ...d,
      dayLabel: monthDayLabel(d.date, today),
    }));
  }, [payload, isMonth]);

  const monthName = useMemo(() => {
    const [y, m] = (payload?.month || localToday().slice(0, 7)).split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }, [payload]);
  const periodPrefix = isMonth ? "Month" : "7-Day";

  // Format and enrich chart items
  const chartData = useMemo(() => {
    return rawData.map((item) => {
      let displayLabel = item.dayLabel;
      if (!displayLabel && item.date) {
        // Fallback if backend returned only raw date
        try {
          const [y, m, d] = item.date.split("-").map(Number);
          const dt = new Date(y, m - 1, d);
          const dayName = dt.toLocaleDateString("en-US", { weekday: "short" });
          displayLabel = `${dayName} (${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")})`;
        } catch {
          displayLabel = item.date;
        }
      }

      return {
        ...item,
        displayLabel: displayLabel || item.date,
        income: Number(item.income || 0),
        expenses: Number(item.expenses || 0),
      };
    });
  }, [rawData]);

  // Aggregate week totals
  const weekSummary = useMemo(() => {
    let totalIncome = 0;
    let totalExpenses = 0;
    let bestDay = { label: "N/A", income: 0 };

    chartData.forEach((d) => {
      totalIncome += d.income;
      totalExpenses += d.expenses;
      if (d.income > bestDay.income) {
        bestDay = { label: d.displayLabel, income: d.income };
      }
    });

    return {
      totalIncome,
      totalExpenses,
      netBalance: totalIncome - totalExpenses,
      bestDay,
    };
  }, [chartData]);

  // Custom Dark Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;

    const dataItem = payload[0]?.payload || {};
    const inc = dataItem.income || 0;
    const exp = dataItem.expenses || 0;
    const net = inc - exp;

    return (
      <div className="bg-surface border border-line-strong p-3 rounded-xl shadow-2xl text-xs min-w-[190px]">
        <div className="border-b border-line pb-2 mb-2">
          <p className="font-bold text-fg text-sm">{label}</p>
          {dataItem.date && (
            <p className="text-[11px] text-fg-dim">{dataItem.date}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Revenue:
            </span>
            <span className="font-bold text-emerald-400">
              Rs. {inc.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-red-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-red-400" />
              Expenses:
            </span>
            <span className="font-bold text-red-400">
              Rs. {exp.toLocaleString()}
            </span>
          </div>
          <div className="border-t border-line pt-1.5 mt-1.5 flex items-center justify-between gap-4">
            <span className="text-fg-dim font-medium">Net Profit:</span>
            <span
              className={`font-bold ${
                net >= 0 ? "text-accent" : "text-red-400"
              }`}
            >
              Rs. {net.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full bg-app border border-line rounded-2xl p-4 sm:p-5 shadow-sm">
      {/* Quick Trend Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <div className="bg-elevated border border-line-strong rounded-xl p-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-fg-dim font-medium">
              {periodPrefix} Total Revenue
            </p>
            <p className="text-base sm:text-lg font-bold text-emerald-400 mt-0.5">
              Rs. {weekSummary.totalIncome.toLocaleString()}
            </p>
          </div>
          <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <FaArrowTrendUp className="text-sm" />
          </span>
        </div>

        <div className="bg-elevated border border-line-strong rounded-xl p-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-fg-dim font-medium">
              {periodPrefix} Total Expenses
            </p>
            <p className="text-base sm:text-lg font-bold text-red-400 mt-0.5">
              Rs. {weekSummary.totalExpenses.toLocaleString()}
            </p>
          </div>
          <span className="p-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20">
            <RiMoneyDollarCircleLine className="text-sm" />
          </span>
        </div>

        <div className="bg-elevated border border-line-strong rounded-xl p-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-fg-dim font-medium">
              {periodPrefix} Net Profit
            </p>
            <p
              className={`text-base sm:text-lg font-bold mt-0.5 ${
                weekSummary.netBalance >= 0 ? "text-accent" : "text-red-400"
              }`}
            >
              Rs. {weekSummary.netBalance.toLocaleString()}
            </p>
          </div>
          <span className="text-[11px] font-semibold text-fg-dim bg-app px-2 py-1 rounded-md border border-line">
            {isMonth ? monthName : "Mon - Sun"}
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <FullScreenLoader />
        </div>
      ) : chartData.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-fg-dim text-sm">
          <p>No financial data recorded for this {isMonth ? "month" : "week"}.</p>
        </div>
      ) : (
        <div className="w-full h-[280px] sm:h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 15, left: 10, bottom: 5 }}
            >
              <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="displayLabel"
                interval={isMonth ? "preserveStartEnd" : 0}
                minTickGap={isMonth ? 12 : 5}
                tick={{ fill: chartColors.tick, fontSize: 11 }}
                axisLine={{ stroke: chartColors.axis }}
                tickLine={{ stroke: chartColors.axis }}
              />
              <YAxis
                tick={{ fill: chartColors.tick, fontSize: 11 }}
                axisLine={{ stroke: chartColors.axis }}
                tickLine={{ stroke: chartColors.axis }}
                tickFormatter={(val) =>
                  val >= 1000
                    ? `Rs. ${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`
                    : `Rs. ${val}`
                }
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="top"
                align="right"
                wrapperStyle={{ paddingBottom: "12px", fontSize: "12px" }}
              />
              <Line
                type="monotone"
                name="Revenue / Income"
                dataKey="income"
                stroke="#10b981"
                strokeWidth={3}
                dot={{ r: isMonth ? 2.5 : 4, fill: "#10b981", strokeWidth: 0 }}
                activeDot={{
                  r: 7,
                  fill: "#10b981",
                  stroke: chartColors.dotRing,
                  strokeWidth: 2,
                }}
              />
              <Line
                type="monotone"
                name="Expenses"
                dataKey="expenses"
                stroke="#ef4444"
                strokeWidth={3}
                dot={{ r: isMonth ? 2.5 : 4, fill: "#ef4444", strokeWidth: 0 }}
                activeDot={{
                  r: 7,
                  fill: "#ef4444",
                  stroke: chartColors.dotRing,
                  strokeWidth: 2,
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default WeeklyFinanceChart;
