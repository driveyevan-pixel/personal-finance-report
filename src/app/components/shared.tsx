"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell as PieCell,
} from "recharts";
import { TrendingUp, TrendingDown, CalendarDays } from "lucide-react";
import { toRupiah, fmtDate } from "../hooks/useMonthlySummary";
import type { Transaction } from "../hooks/useMonthlySummary";
import { useDailyExpenseChart, type ChartRange } from "../hooks/useDailyExpenseChart";

// ─── Color maps ───────────────────────────────────────────────────────────────

export const CAT_COLORS: Record<string, string> = {
  Makanan:   "#D4845A",
  Transport: "#6A8FA8",
  Belanja:   "#C8A040",
  Hiburan:   "#9070B0",
  Kesehatan: "#4A9460",
  Gaji:      "#4A9460",
  Allowance: "#C8A040",
  Business:  "#6A8FA8",
  Gift:      "#D4845A",
  Lainnya:   "#908070",
};

export const CAT_COLOR_LIST = [
  "#D4845A","#C8A040","#4A9460","#6A8FA8",
  "#9070B0","#B8785A","#5A9080","#908070",
];

// Badge colors — WCAG AA compliant on light surfaces (4.5:1+)
export const TX_CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  Makanan:   { bg: "rgba(168,94,40,0.14)",   text: "#7A3A10" },
  Transport: { bg: "rgba(50,100,140,0.14)",  text: "#1E4E72" },
  Belanja:   { bg: "rgba(140,100,20,0.14)",  text: "#6A4C00" },
  Hiburan:   { bg: "rgba(100,60,140,0.14)",  text: "#4A2480" },
  Kesehatan: { bg: "rgba(30,100,55,0.14)",   text: "#1A5A30" },
  Gaji:      { bg: "rgba(30,100,55,0.14)",   text: "#1A5A30" },
  Allowance: { bg: "rgba(140,100,20,0.14)",  text: "#6A4C00" },
  Business:  { bg: "rgba(50,100,140,0.14)",  text: "#1E4E72" },
  Gift:      { bg: "rgba(168,94,40,0.14)",   text: "#7A3A10" },
  Lainnya:   { bg: "rgba(80,65,50,0.14)",    text: "#4A3828" },
};

// Dark-mode variant — same hue, brighter text on dark backgrounds (4.5:1+ on #231E18)
export const TX_CATEGORY_COLORS_DARK: Record<string, { bg: string; text: string }> = {
  Makanan:   { bg: "rgba(212,132,90,0.22)",  text: "#F0A060" },
  Transport: { bg: "rgba(106,143,168,0.22)", text: "#70A8D0" },
  Belanja:   { bg: "rgba(200,160,64,0.22)",  text: "#F0C040" },
  Hiburan:   { bg: "rgba(144,112,176,0.22)", text: "#C090E0" },
  Kesehatan: { bg: "rgba(74,148,96,0.22)",   text: "#70C090" },
  Gaji:      { bg: "rgba(74,148,96,0.22)",   text: "#70C090" },
  Allowance: { bg: "rgba(200,160,64,0.22)",  text: "#F0C040" },
  Business:  { bg: "rgba(106,143,168,0.22)", text: "#70A8D0" },
  Gift:      { bg: "rgba(212,132,90,0.22)",  text: "#F0A060" },
  Lainnya:   { bg: "rgba(144,128,112,0.22)", text: "#B0A090" },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

export type MonthOption = { key: string; label: string };

export function monthsList(): MonthOption[] {
  const now = new Date();
  const out: MonthOption[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("id-ID", { month: "long", year: "numeric" }),
    });
  }
  return out;
}

export const toShort = (n: number) => {
  const v = Math.abs(n);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}jt`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}rb`;
  return `${v}`;
};

// ─── CategoryBadge ────────────────────────────────────────────────────────────

// CSS-variable-driven badge: light and dark colors injected as custom properties
// so the badge adapts to theme without needing a `dark` prop passed down.
const BADGE_VARS: Record<string, string> = {
  Makanan:   "--badge-makanan",
  Transport: "--badge-transport",
  Belanja:   "--badge-belanja",
  Hiburan:   "--badge-hiburan",
  Kesehatan: "--badge-kesehatan",
  Gaji:      "--badge-gaji",
  Allowance: "--badge-allowance",
  Business:  "--badge-business",
  Gift:      "--badge-gift",
  Lainnya:   "--badge-lainnya",
};

export function CategoryBadge({ cat, dark }: { cat: string; dark?: boolean }) {
  // Prefer CSS-variable approach (theme-aware); fall back to explicit map for
  // programmatic uses that still pass `dark`.
  const varName = BADGE_VARS[cat];
  if (varName && !dark) {
    return (
      <span
        className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
        style={{
          backgroundColor: `var(${varName}-bg)`,
          color: `var(${varName}-fg)`,
        }}
      >
        {cat}
      </span>
    );
  }
  const map = dark ? TX_CATEGORY_COLORS_DARK : TX_CATEGORY_COLORS;
  const style = map[cat] ?? (dark
    ? { bg: "rgba(144,128,112,0.22)", text: "#B0A090" }
    : { bg: "rgba(144,128,112,0.18)", text: "#706050" });
  return (
    <span
      className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      {cat}
    </span>
  );
}

// ─── MonthSelect ──────────────────────────────────────────────────────────────

export function MonthSelect({
  value,
  months,
  onChange,
}: {
  value: string;
  months: MonthOption[];
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-xl px-3 py-1.5 text-xs outline-none"
      style={{
        backgroundColor: "var(--surface)",
        border: "1px solid var(--border)",
        color: "var(--text2)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      {months.map((m) => (
        <option key={m.key} value={m.key}>{m.label}</option>
      ))}
    </select>
  );
}

// ─── SummaryCard ─────────────────────────────────────────────────────────────

export function SummaryCard({
  label, value, change, variant,
}: {
  label: string; value: string; change?: string;
  variant: "income" | "expense" | "balance";
}) {
  const isBalance = variant === "balance";
  const isIncome  = variant === "income";

  if (isBalance) {
    return (
      <div style={{
        borderRadius: 20, padding: "20px 24px",
        backgroundColor: "var(--balance-bg)",
        boxShadow: "0 4px 20px rgba(58,37,16,0.4)",
        display: "flex", alignItems: "center", gap: 16,
      }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12, flexShrink: 0,
          backgroundColor: "rgba(255,255,255,0.14)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          {/* Wallet icon */}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="rgba(245,238,228,0.95)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 7H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2Z"/>
            <circle cx="12" cy="12" r="2"/>
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 12, color: "rgba(245,238,228,0.75)", marginBottom: 2 }}>{label}</p>
          <p style={{ fontSize: 26, fontWeight: 700, color: "var(--balance-fg)", fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>{value}</p>
        </div>
        {change && (
          <span style={{
            fontSize: 11, fontWeight: 600, flexShrink: 0,
            color: "rgba(245,238,228,0.9)",
            backgroundColor: "rgba(255,255,255,0.14)",
            padding: "3px 9px", borderRadius: 99,
          }}>{change}</span>
        )}
      </div>
    );
  }

  /* income / expense */
  const bgColor   = isIncome ? "var(--income-bg)"  : "var(--expense-bg)";
  const iconColor = isIncome ? "var(--income)"     : "var(--expense)";
  const valColor  = isIncome ? "var(--income)"     : "var(--expense)";

  const iconSvg = isIncome ? (
    /* TrendingUp */
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke={iconColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
      <polyline points="17 6 23 6 23 12"/>
    </svg>
  ) : (
    /* TrendingDown */
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke={iconColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/>
      <polyline points="17 18 23 18 23 12"/>
    </svg>
  );

  return (
    <div style={{
      borderRadius: 20, padding: "20px 24px",
      backgroundColor: "var(--card)", border: "1px solid var(--border)",
      boxShadow: "var(--shadow-sm)",
      display: "flex", alignItems: "center", gap: 16,
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: 12, flexShrink: 0,
        backgroundColor: bgColor,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>{iconSvg}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 2 }}>{label}</p>
        <p style={{ fontSize: 26, fontWeight: 700, color: valColor, fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>{value}</p>
      </div>
      {change && (
        <span style={{
          fontSize: 11, fontWeight: 600, flexShrink: 0,
          color: change.startsWith("▲") ? "var(--income)" : "var(--expense)",
          backgroundColor: change.startsWith("▲") ? "var(--income-bg)" : "var(--expense-bg)",
          padding: "3px 9px", borderRadius: 99,
        }}>{change}</span>
      )}
    </div>
  );
}

// ─── DailyExpenseChart ───────────────────────────────────────────────────────
// Self-contained: owns the range state via useDailyExpenseChart hook.
// Accepts `transactions` and `theme`; everything else is internal.

export function DailyExpenseChart({
  transactions,
  theme,
}: {
  transactions: Transaction[];
  theme: "light" | "dark";
}) {
  const chart = useDailyExpenseChart(transactions);

  const hasData = chart.points.some((p) => p.expense > 0);
  const diff    = chart.totalExpense - chart.prevTotalExpense;

  // For 30d or month ranges, skip every-other label to avoid crowding
  const tickInterval = chart.points.length > 14 ? Math.ceil(chart.points.length / 10) - 1 : 0;

  const RANGE_OPTS: { key: ChartRange; label: string }[] = [
    { key: "7d",     label: "7 Hari"  },
    { key: "30d",    label: "30 Hari" },
    { key: "custom", label: "Tanggal" },
  ];

  return (
    <div
      style={{
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: 20,
        boxShadow: "var(--shadow-sm)",
        padding: "22px 24px 20px",
      }}
    >
      {/* ── Header row ── */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 12,
        }}
      >
        {/* Left — icon + title + total */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 6 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 8,
              backgroundColor: "var(--accent)",
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6"  y1="20" x2="6"  y2="14"/>
              </svg>
            </div>
            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>
              Pengeluaran
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: "var(--text)", fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
              {toRupiah(chart.totalExpense)}
            </span>
            {chart.diffPct !== null && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: 99,
                  backgroundColor: diff >= 0 ? "var(--expense-bg)" : "var(--income-bg)",
                  color: diff >= 0 ? "var(--expense)" : "var(--income)",
                }}
              >
                {diff >= 0 ? "▲" : "▼"} {Math.abs(chart.diffPct)}%
              </span>
            )}
          </div>
          {chart.prevTotalExpense > 0 && (
            <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 3 }}>
              Dari kemarin: {toRupiah(chart.prevTotalExpense)}
            </p>
          )}
        </div>

        {/* Right — range pills compact */}
        <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {RANGE_OPTS.map(({ key, label }) => {
            const active = chart.range === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => chart.setRange(key)}
                style={{
                  borderRadius: 99,
                  padding: "5px 11px",
                  fontSize: 11,
                  fontWeight: 600,
                  border: active ? "none" : "1px solid var(--border)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                  backgroundColor: active ? "var(--accent)" : "var(--surface)",
                  color: active ? "#fff" : "var(--text2)",
                  transition: "all 0.15s",
                }}
              >
                {label}
                {key === "custom" && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom date range inputs */}
      {chart.range === "custom" && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <input
            type="date"
            value={chart.customFrom}
            onChange={(e) => chart.setCustomFrom(e.target.value)}
            style={{
              borderRadius: 10,
              padding: "6px 10px",
              fontSize: 12,
              outline: "none",
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--text)",
            }}
          />
          <span style={{ fontSize: 12, color: "var(--muted)" }}>–</span>
          <input
            type="date"
            value={chart.customTo}
            onChange={(e) => chart.setCustomTo(e.target.value)}
            style={{
              borderRadius: 10,
              padding: "6px 10px",
              fontSize: 12,
              outline: "none",
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--text)",
            }}
          />
        </div>
      )}

      {/* ── Chart ── */}
      <div style={{ height: 200 }}>
        {!hasData ? (
          <div
            style={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              borderRadius: 12,
              border: "1px dashed var(--border2)",
            }}
          >
            <TrendingUp style={{ width: 28, height: 28, color: "var(--muted)" }} />
            <p style={{ fontSize: 13, color: "var(--muted)" }}>Belum ada transaksi pada periode ini.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chart.points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="dailyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="var(--chart-line)" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="var(--chart-line)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="var(--chart-grid)"
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--chart-tick)" }}
                axisLine={false}
                tickLine={false}
                interval={tickInterval}
              />
              <YAxis
                tickFormatter={toShort}
                tick={{ fontSize: 11, fill: "var(--chart-tick)" }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <Tooltip
                content={(props) => {
                  if (!props.active || !props.payload?.length) return null;
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  const d = (props.payload[0] as any).payload as {
                    fullLabel: string;
                    expense: number;
                    txCount: number;
                  };
                  return (
                    <div
                      style={{
                        borderRadius: 12,
                        padding: "10px 14px",
                        backgroundColor: theme === "dark" ? "#231E18" : "#fff",
                        border: "1px solid var(--border)",
                        boxShadow: "var(--shadow-md)",
                        fontSize: 12,
                        color: "var(--text)",
                        maxWidth: 200,
                      }}
                    >
                      <p style={{ fontWeight: 600, marginBottom: 4 }}>{toRupiah(d.expense)}</p>
                      <p style={{ color: "var(--muted)", marginBottom: 2 }}>{d.fullLabel}</p>
                      <p style={{ color: "var(--muted)" }}>
                        {d.txCount === 0 ? "Tidak ada transaksi" : `${d.txCount} transaksi`}
                      </p>
                    </div>
                  );
                }}
                cursor={{
                  stroke: "var(--chart-line)",
                  strokeWidth: 1,
                  strokeDasharray: "4 4",
                }}
              />
              <Area
                type="monotone"
                dataKey="expense"
                stroke="var(--chart-line)"
                strokeWidth={2.5}
                fill="url(#dailyGrad)"
                dot={{ fill: "var(--chart-line)", r: 4, strokeWidth: 0 }}
                activeDot={{ r: 6, fill: "var(--chart-line)", stroke: "#fff", strokeWidth: 2 }}
                isAnimationActive
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

// ─── CashFlowCard (compact, no oversized gauge) ───────────────────────────────

export function CashFlowCard({
  balance,
  income,
  expense,
}: {
  balance: number;
  income: number;
  expense?: number;
}) {
  const exp = expense ?? 0;
  const savingRate = income > 0 ? Math.round((balance / income) * 100) : 0;
  const expensePct = income > 0 ? Math.min(Math.round((exp / income) * 100), 100) : 0;

  return (
    <div
      className="rounded-2xl p-5"
      style={{
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>Cash Flow</span>
        <span
          className="text-xs rounded-full px-2.5 py-1 font-medium"
          style={{ backgroundColor: "var(--surface)", color: "var(--muted)" }}
        >
          Bulan ini
        </span>
      </div>

      {/* Big balance */}
      <div className="mb-4">
        <p className="text-xs" style={{ color: "var(--muted)" }}>Saldo tersisa</p>
        <p
          className="text-3xl font-bold tabular-nums mt-1"
          style={{ color: balance >= 0 ? "var(--income)" : "var(--expense)" }}
        >
          {toRupiah(balance)}
        </p>
        {income > 0 && (
          <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
            {savingRate}% dari pemasukan tersisa
          </p>
        )}
      </div>

      {/* Income vs expense bars */}
      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span style={{ color: "var(--muted)" }}>Pemasukan</span>
            <span className="tabular-nums font-medium" style={{ color: "var(--income)" }}>
              {toRupiah(income)}
            </span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--surface)" }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: "100%", backgroundColor: "var(--income)" }}
            />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span style={{ color: "var(--muted)" }}>Pengeluaran</span>
            <span className="tabular-nums font-medium" style={{ color: "var(--expense)" }}>
              {toRupiah(exp)}
            </span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--surface)" }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${expensePct}%`, backgroundColor: "var(--expense)" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── ExpensesCategoryCard ─────────────────────────────────────────────────────

export function ExpensesCategoryCard({
  byCategory,
  totalExpense,
  period,
  months,
  onPeriodChange,
}: {
  byCategory: [string, number][];
  totalExpense: number;
  period: string;
  months: MonthOption[];
  onPeriodChange: (v: string) => void;
}) {
  const pieData = byCategory.map(([name, value]) => ({ name, value }));

  return (
    <div
      className="rounded-2xl p-5"
      style={{
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingDown className="h-4 w-4" style={{ color: "var(--accent)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
            Kategori Pengeluaran
          </span>
        </div>
        <MonthSelect value={period} months={months} onChange={onPeriodChange} />
      </div>

      {byCategory.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 gap-2">
          <div className="h-20 w-20 rounded-full" style={{ backgroundColor: "var(--surface)" }} />
          <p className="text-xs" style={{ color: "var(--muted)" }}>Belum ada data pengeluaran</p>
        </div>
      ) : (
        <div className="flex items-center gap-5">
          {/* Donut */}
          <div className="relative flex-shrink-0">
            <PieChart width={148} height={148}>
              <Pie
                data={pieData}
                cx={70}
                cy={70}
                innerRadius={44}
                outerRadius={68}
                paddingAngle={2}
                dataKey="value"
                strokeWidth={0}
              >
                {pieData.map((entry, idx) => (
                  <PieCell
                    key={entry.name}
                    fill={CAT_COLORS[entry.name] ?? CAT_COLOR_LIST[idx % CAT_COLOR_LIST.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(v: unknown) => [
                  `Rp ${Number(v).toLocaleString("id-ID")}`,
                  "Pengeluaran",
                ]}
                contentStyle={{ fontSize: 11, borderRadius: 8 }}
              />
            </PieChart>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs font-bold tabular-nums" style={{ color: "var(--text)" }}>
                {toRupiah(totalExpense)}
              </span>
              <span className="text-xs" style={{ color: "var(--muted)" }}>Total</span>
            </div>
          </div>

          {/* Legend */}
          <ul className="flex-1 space-y-2 min-w-0">
            {byCategory.slice(0, 6).map(([name, value], idx) => {
              const color = CAT_COLORS[name] ?? CAT_COLOR_LIST[idx % CAT_COLOR_LIST.length];
              const pct = totalExpense > 0 ? Math.round((value / totalExpense) * 100) : 0;
              return (
                <li key={name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2 w-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-xs truncate" style={{ color: "var(--text2)" }}>{name}</span>
                  </span>
                  <span className="text-xs tabular-nums flex-shrink-0" style={{ color: "var(--muted)" }}>
                    {pct}%
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── TransactionListItem ──────────────────────────────────────────────────────

export function TransactionListItem({
  tx,
  dark,
  onEdit,
  onRemove,
}: {
  tx: Transaction;
  dark?: boolean;
  onEdit?: (tx: Transaction) => void;
  onRemove?: (id: string) => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl"
      style={{
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <CategoryBadge cat={tx.category} dark={dark} />
        <div className="min-w-0">
          <p className="text-xs font-medium truncate" style={{ color: "var(--text)" }}>
            {tx.note || tx.category}
          </p>
          <p className="text-xs flex items-center gap-1 mt-0.5" style={{ color: "var(--muted)" }}>
            <CalendarDays className="h-3 w-3 flex-shrink-0" />
            {fmtDate(tx.date)}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <span
          className="text-sm font-semibold tabular-nums"
          style={{ color: tx.type === "income" ? "var(--income)" : "var(--expense)" }}
        >
          {tx.type === "income" ? "+" : "−"}{toRupiah(tx.amount)}
        </span>
        {onEdit && (
          <button
            type="button"
            onClick={() => onEdit(tx)}
            className="text-xs px-2 py-1 rounded-lg"
            style={{ color: "var(--muted)", backgroundColor: "var(--surface)" }}
          >
            Edit
          </button>
        )}
        {onRemove && (
          <button
            type="button"
            onClick={() => onRemove(tx.id)}
            className="text-xs px-2 py-1 rounded-lg"
            style={{ color: "var(--expense)", backgroundColor: "var(--surface)" }}
          >
            Hapus
          </button>
        )}
      </div>
    </div>
  );
}
