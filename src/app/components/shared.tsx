"use client";

import { useEffect, useRef, useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell as PieCell,
} from "recharts";
import {
  Archive, BarChart3, CalendarDays, ChevronLeft, ChevronRight,
  PieChart as PieChartIcon, TrendingDown, TrendingUp, Wallet, X,
} from "lucide-react";
import { fmtDate, toRupiah } from "../hooks/useMonthlySummary";
import type { Transaction, TxType } from "../hooks/useMonthlySummary";
import { useDailyExpenseChart, type ChartRange } from "../hooks/useDailyExpenseChart";

// ─── Shared Constants ─────────────────────────────────────────────────────────

export const CATEGORIES: Record<TxType, string[]> = {
  income:  ["Gaji", "Bonus", "Investasi", "Allowance", "Business", "Gift", "Lainnya"],
  expense: ["Makanan", "Transport", "Belanja", "Hiburan", "Kesehatan", "Lainnya"],
};

export const CAT_COLORS: Record<string, string> = {
  Makanan:   "#D96B27",
  Transport: "#3B82C4",
  Belanja:   "#C8A020",
  Hiburan:   "#9050C0",
  Kesehatan: "#1E8A48",
  Gaji:      "#1E8A48",
  Bonus:     "#B87010",
  Investasi: "#3B82C4",
  Allowance: "#C8A020",
  Business:  "#3B82C4",
  Gift:      "#D96B27",
  Lainnya:   "#907868",
};

const CAT_COLOR_LIST = [
  "#D96B27", "#C8A020", "#1E8A48", "#3B82C4",
  "#9050C0", "#B87010", "#5A9080", "#907868",
];

const BADGE_VARS: Record<string, string> = {
  Makanan:   "--badge-makanan",
  Transport: "--badge-transport",
  Belanja:   "--badge-belanja",
  Hiburan:   "--badge-hiburan",
  Kesehatan: "--badge-kesehatan",
  Gaji:      "--badge-gaji",
  Bonus:     "--badge-bonus",
  Investasi: "--badge-investasi",
  Allowance: "--badge-allowance",
  Business:  "--badge-business",
  Gift:      "--badge-gift",
  Lainnya:   "--badge-lainnya",
};

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

export type MonthOption = { key: string; label: string };

export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fmtMonth(ym: string): string {
  const [y, m] = ym.split("-");
  const name = MONTH_NAMES[Number(m) - 1];
  return name ? `${name} ${y}` : ym;
}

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

export function trendBadge(current: number, previous: number): { text: string; isUp: boolean } | undefined {
  if (previous <= 0) return undefined;
  const pct = Math.round(((current - previous) / previous) * 100);
  const isUp = current >= previous;
  return { text: `${isUp ? "+" : ""}${pct}%`, isUp };
}

// ─── CategoryBadge ────────────────────────────────────────────────────────────

export function CategoryBadge({ cat }: { cat: string }) {
  const varName = BADGE_VARS[cat];
  return (
    <span
      style={{
        display: "inline-block",
        borderRadius: 99,
        padding: "2px 10px",
        fontSize: 11,
        fontWeight: 600,
        whiteSpace: "nowrap",
        backgroundColor: varName ? `var(${varName}-bg)` : "var(--surface)",
        color: varName ? `var(${varName}-fg)` : "var(--muted)",
      }}
    >
      {cat}
    </span>
  );
}

// ─── MonthSelect ──────────────────────────────────────────────────────────────

export function MonthSelect({ value, months, onChange }: {
  value: string; months: MonthOption[]; onChange: (v: string) => void;
}) {
  return (
    <select
      aria-label="Pilih bulan"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        borderRadius: 10,
        padding: "5px 10px",
        fontSize: 12,
        outline: "none",
        backgroundColor: "var(--surface)",
        border: "1px solid var(--border)",
        color: "var(--text2)",
        cursor: "pointer",
      }}
    >
      {months.map((m) => (
        <option key={m.key} value={m.key}>{m.label}</option>
      ))}
    </select>
  );
}

// ─── SummaryCard ──────────────────────────────────────────────────────────────

export function SummaryCard({ label, value, trend, variant, compact }: {
  label: string;
  value: string;
  trend?: { text: string; isUp: boolean };
  variant: "income" | "expense" | "balance";
  compact?: boolean;
}) {
  const isBalance = variant === "balance";
  const isIncome = variant === "income";

  // For income, up is good (green); for expense, up is bad (red)
  const trendGood = isIncome ? trend?.isUp : !trend?.isUp;
  const trendColor = trendGood ? "var(--income)" : "var(--expense)";
  const trendBg = trendGood ? "var(--income-bg)" : "var(--expense-bg)";

  const iconColor = isBalance ? "var(--accent)" : isIncome ? "var(--income)" : "var(--expense)";
  const iconBg = isBalance ? "var(--accent-dim)" : isIncome ? "var(--income-bg)" : "var(--expense-bg)";
  const valColor = isBalance ? "var(--text)" : isIncome ? "var(--income)" : "var(--expense)";

  return (
    <div
      style={{
        borderRadius: 16,
        padding: compact ? "14px 14px 12px" : "18px 20px",
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
        display: "flex",
        alignItems: "center",
        gap: compact ? 10 : 14,
      }}
    >
      <div
        style={{
          width: compact ? 34 : 42,
          height: compact ? 34 : 42,
          borderRadius: 12,
          flexShrink: 0,
          backgroundColor: iconBg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isBalance ? (
          <Wallet style={{ width: compact ? 17 : 20, height: compact ? 17 : 20, color: iconColor }} />
        ) : isIncome ? (
          <TrendingUp style={{ width: compact ? 17 : 20, height: compact ? 17 : 20, color: iconColor }} />
        ) : (
          <TrendingDown style={{ width: compact ? 17 : 20, height: compact ? 17 : 20, color: iconColor }} />
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 11, color: "var(--muted)", margin: "0 0 3px", fontWeight: 500 }}>
          {label}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <p
            style={{
              fontSize: compact ? 16 : 20,
              fontWeight: 700,
              color: valColor,
              fontVariantNumeric: "tabular-nums",
              lineHeight: 1.15,
              margin: 0,
            }}
          >
            {value}
          </p>
          {trend && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: trendColor,
                backgroundColor: trendBg,
                padding: "2px 8px",
                borderRadius: 99,
              }}
            >
              {trend.text}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── DailyExpenseChart ────────────────────────────────────────────────────────

export function DailyExpenseChart({ transactions }: {
  transactions: Transaction[];
  theme?: "light" | "dark";
}) {
  const chart = useDailyExpenseChart(transactions);
  const hasData = chart.points.some((p) => p.expense > 0);
  const diff = chart.totalExpense - chart.prevTotalExpense;
  const tickInterval = chart.points.length > 14 ? Math.ceil(chart.points.length / 8) - 1 : 0;

  const RANGE_OPTS: { key: ChartRange; label: string }[] = [
    { key: "7d",     label: "7 Hari" },
    { key: "30d",    label: "30 Hari" },
    { key: "month",  label: "Bulan Ini" },
    { key: "custom", label: "Tanggal" },
  ];

  return (
    <div
      style={{
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: 16,
        boxShadow: "var(--shadow-sm)",
        padding: "18px 20px",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: "var(--accent-dim)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <BarChart3 style={{ width: 14, height: 14, color: "var(--accent)" }} />
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>
              Pengeluaran Harian
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "var(--text)",
                fontVariantNumeric: "tabular-nums",
                lineHeight: 1.1,
              }}
            >
              {toRupiah(chart.totalExpense)}
            </span>
            {chart.diffPct !== null && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "3px 9px",
                  borderRadius: 99,
                  backgroundColor: diff >= 0 ? "var(--expense-bg)" : "var(--income-bg)",
                  color: diff >= 0 ? "var(--expense)" : "var(--income)",
                }}
              >
                {diff >= 0 ? "+" : ""}{chart.diffPct}%
              </span>
            )}
          </div>
          {chart.prevTotalExpense > 0 && (
            <p style={{ fontSize: 11, color: "var(--muted)", margin: "4px 0 0" }}>
              Periode sebelumnya: {toRupiah(chart.prevTotalExpense)}
            </p>
          )}
        </div>

        {/* Range pills */}
        <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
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
                  border: active ? "1px solid var(--accent)" : "1px solid var(--border)",
                  cursor: "pointer",
                  backgroundColor: active ? "var(--accent)" : "var(--surface)",
                  color: active ? "#fff" : "var(--text2)",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom date inputs */}
      {chart.range === "custom" && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <input
            aria-label="Tanggal mulai"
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
            aria-label="Tanggal akhir"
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

      {/* Chart */}
      <div style={{ height: 205 }}>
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
            <TrendingUp style={{ width: 26, height: 26, color: "var(--muted)" }} />
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>
              Belum ada data pengeluaran.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chart.points} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="dailyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-line)" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="var(--chart-line)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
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
                width={46}
              />
              <Tooltip
                content={(props) => {
                  if (!props.active || !props.payload?.length) return null;
                  const payload = props.payload[0]?.payload as
                    | { fullLabel: string; expense: number; txCount: number }
                    | undefined;
                  if (!payload) return null;
                  return (
                    <div
                      style={{
                        borderRadius: 12,
                        padding: "10px 14px",
                        backgroundColor: "var(--card)",
                        border: "1px solid var(--border)",
                        boxShadow: "var(--shadow-md)",
                        fontSize: 12,
                        color: "var(--text)",
                      }}
                    >
                      <p style={{ fontWeight: 700, margin: "0 0 3px" }}>{toRupiah(payload.expense)}</p>
                      <p style={{ color: "var(--muted)", margin: "0 0 2px" }}>{payload.fullLabel}</p>
                      <p style={{ color: "var(--muted)", margin: 0 }}>
                        {payload.txCount === 0 ? "Tidak ada transaksi" : `${payload.txCount} transaksi`}
                      </p>
                    </div>
                  );
                }}
                cursor={{ stroke: "var(--chart-line)", strokeWidth: 1, strokeDasharray: "4 4" }}
              />
              <Area
                type="monotone"
                dataKey="expense"
                stroke="var(--chart-line)"
                strokeWidth={2.5}
                fill="url(#dailyGrad)"
                dot={{ fill: "var(--chart-line)", r: 3, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: "var(--chart-line)", stroke: "var(--card)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

// ─── ExpensesCategoryCard ─────────────────────────────────────────────────────

export function ExpensesCategoryCard({ byCategory, totalExpense, period, months, onPeriodChange }: {
  byCategory: [string, number][];
  totalExpense: number;
  period: string;
  months: MonthOption[];
  onPeriodChange: (v: string) => void;
}) {
  const pieData = byCategory.map(([name, value]) => ({ name, value }));

  return (
    <div
      style={{
        borderRadius: 16,
        padding: "18px 20px",
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              backgroundColor: "var(--accent-dim)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <PieChartIcon style={{ width: 14, height: 14, color: "var(--accent)" }} />
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>
            Kategori Pengeluaran
          </span>
        </div>
        <MonthSelect value={period} months={months} onChange={onPeriodChange} />
      </div>

      {byCategory.length === 0 ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "32px 0", gap: 8 }}>
          <div style={{ width: 68, height: 68, borderRadius: "50%", backgroundColor: "var(--surface)", border: "1px dashed var(--border2)" }} />
          <p style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>Belum ada data pengeluaran</p>
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ position: "relative", flexShrink: 0 }}>
            <PieChart width={140} height={140}>
              <Pie
                data={pieData}
                cx={66}
                cy={66}
                innerRadius={42}
                outerRadius={64}
                paddingAngle={2}
                dataKey="value"
                strokeWidth={0}
                isAnimationActive={false}
              >
                {pieData.map((entry, idx) => (
                  <PieCell
                    key={entry.name}
                    fill={CAT_COLORS[entry.name] ?? CAT_COLOR_LIST[idx % CAT_COLOR_LIST.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(v: unknown) => [toRupiah(Number(v)), "Pengeluaran"]}
                contentStyle={{
                  fontSize: 11,
                  borderRadius: 10,
                  backgroundColor: "var(--card)",
                  border: "1px solid var(--border)",
                  color: "var(--text)",
                }}
              />
            </PieChart>
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                pointerEvents: "none",
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "var(--text)",
                  fontVariantNumeric: "tabular-nums",
                  textAlign: "center",
                  lineHeight: 1.2,
                  maxWidth: 74,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {toShort(totalExpense)}
              </span>
              <span style={{ fontSize: 10, color: "var(--muted)" }}>Total</span>
            </div>
          </div>

          <ul style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7, minWidth: 0, margin: 0, padding: 0, listStyle: "none" }}>
            {byCategory.slice(0, 6).map(([name, value], idx) => {
              const color = CAT_COLORS[name] ?? CAT_COLOR_LIST[idx % CAT_COLOR_LIST.length];
              const pct = totalExpense > 0 ? Math.round((value / totalExpense) * 100) : 0;
              return (
                <li key={name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", flexShrink: 0, backgroundColor: color }} />
                    <span style={{ fontSize: 12, color: "var(--text2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {name}
                    </span>
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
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

// ─── Shared ArchiveModal ──────────────────────────────────────────────────────

export function ArchiveModal({
  archivedMonths,
  getArchivedTransactions,
  onClose,
  fullScreen = false,
}: {
  archivedMonths: string[];
  getArchivedTransactions: (month: string) => Promise<Transaction[]>;
  onClose: () => void;
  fullScreen?: boolean;
}) {
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [archivedTxs, setArchivedTxs] = useState<Transaction[]>([]);
  const [loadingTxs, setLoadingTxs] = useState(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const selectMonth = async (month: string) => {
    const reqId = ++requestIdRef.current;
    setSelectedMonth(month);
    setLoadingTxs(true);
    const txs = await getArchivedTransactions(month);
    if (requestIdRef.current !== reqId) return;
    setArchivedTxs(txs);
    setLoadingTxs(false);
  };

  const income = archivedTxs.filter((t) => t.type === "income").reduce((a, b) => a + b.amount, 0);
  const expense = archivedTxs.filter((t) => t.type === "expense").reduce((a, b) => a + b.amount, 0);

  return (
    <div
      className={fullScreen ? undefined : "kk-fade-in"}
      style={
        fullScreen
          ? { position: "fixed", inset: 0, zIndex: 100, backgroundColor: "var(--bg)", display: "flex", flexDirection: "column" }
          : {
              position: "fixed",
              inset: 0,
              zIndex: 60,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
              backgroundColor: "rgba(0, 0, 0, 0.6)",
              backdropFilter: "blur(6px)",
            }
      }
      onClick={(e) => {
        if (!fullScreen && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Arsip Transaksi"
        className={fullScreen ? "kk-tab-in" : "liquid-glass-strong kk-modal-in"}
        style={
          fullScreen
            ? { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }
            : {
                width: "100%",
                maxWidth: 640,
                maxHeight: "82vh",
                borderRadius: 22,
                border: "1px solid var(--glass-border)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }
        }
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: fullScreen ? "16px 16px 12px" : "18px 22px 14px",
            borderBottom: "1px solid var(--border)",
            backgroundColor: fullScreen ? "var(--bg)" : "transparent",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {fullScreen && selectedMonth ? (
              <button
                type="button"
                aria-label="Kembali ke daftar bulan"
                onClick={() => setSelectedMonth(null)}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 99,
                  border: "1px solid var(--border)",
                  backgroundColor: "var(--card)",
                  color: "var(--text2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <ChevronLeft style={{ width: 16, height: 16 }} />
              </button>
            ) : (
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 9,
                  backgroundColor: "var(--accent-dim)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Archive style={{ width: 15, height: 15, color: "var(--accent)" }} />
              </div>
            )}
            <span style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>
              {fullScreen && selectedMonth ? fmtMonth(selectedMonth) : "Arsip Transaksi"}
            </span>
          </div>
          <button
            type="button"
            aria-label="Tutup modal arsip"
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 99,
              border: "1px solid var(--border)",
              backgroundColor: "var(--surface)",
              color: "var(--text2)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X style={{ width: 16, height: 16 }} />
          </button>
        </div>

        {/* Body */}
        {fullScreen ? (
          <div style={{ flex: 1, overflowY: "auto" }}>
            {!selectedMonth ? (
              <div style={{ padding: "8px 0" }}>
                {archivedMonths.length === 0 ? (
                  <p style={{ fontSize: 13, color: "var(--muted)", textAlign: "center", padding: 32 }}>
                    Belum ada bulan yang diarsipkan.
                  </p>
                ) : (
                  archivedMonths.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => void selectMonth(m)}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        padding: "16px 20px",
                        fontSize: 14,
                        fontWeight: 600,
                        color: "var(--text)",
                        backgroundColor: "transparent",
                        border: "none",
                        borderBottom: "1px solid var(--border)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <span>{fmtMonth(m)}</span>
                      <ChevronRight style={{ width: 16, height: 16, color: "var(--muted)" }} />
                    </button>
                  ))
                )}
              </div>
            ) : (
              <ArchiveMonthDetails
                loading={loadingTxs}
                income={income}
                expense={expense}
                txs={archivedTxs}
              />
            )}
          </div>
        ) : (
          <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
            <div style={{ width: 185, borderRight: "1px solid var(--border)", overflowY: "auto", flexShrink: 0 }}>
              {archivedMonths.length === 0 ? (
                <p style={{ fontSize: 12, color: "var(--muted)", padding: 16 }}>Kosong</p>
              ) : (
                archivedMonths.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => void selectMonth(m)}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "12px 16px",
                      fontSize: 13,
                      fontWeight: selectedMonth === m ? 700 : 400,
                      color: selectedMonth === m ? "var(--accent)" : "var(--text2)",
                      backgroundColor: selectedMonth === m ? "var(--surface)" : "transparent",
                      border: "none",
                      borderBottom: "1px solid var(--border)",
                      cursor: "pointer",
                    }}
                  >
                    {fmtMonth(m)}
                  </button>
                ))
              )}
            </div>
            <div style={{ flex: 1, overflowY: "auto" }}>
              {!selectedMonth ? (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", padding: 32 }}>
                  <p style={{ fontSize: 13, color: "var(--muted)" }}>
                    Pilih bulan di kiri untuk melihat transaksi.
                  </p>
                </div>
              ) : (
                <ArchiveMonthDetails
                  loading={loadingTxs}
                  income={income}
                  expense={expense}
                  txs={archivedTxs}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ArchiveMonthDetails({
  loading,
  income,
  expense,
  txs,
}: {
  loading: boolean;
  income: number;
  expense: number;
  txs: Transaction[];
}) {
  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 48 }}>
        <p style={{ fontSize: 13, color: "var(--muted)" }}>Memuat...</p>
      </div>
    );
  }

  return (
    <>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 10,
          padding: "14px 16px 12px",
          borderBottom: "1px solid var(--border)",
        }}
      >
        {[
          { label: "Pemasukan", value: toRupiah(income), color: "var(--income)" },
          { label: "Pengeluaran", value: toRupiah(expense), color: "var(--expense)" },
          { label: "Saldo", value: toRupiah(income - expense), color: "var(--text)" },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ backgroundColor: "var(--surface)", borderRadius: 10, padding: "10px 12px" }}>
            <p style={{ fontSize: 10, color: "var(--muted)", margin: "0 0 3px" }}>{label}</p>
            <p style={{ fontSize: 13, fontWeight: 700, color, margin: 0 }}>{value}</p>
          </div>
        ))}
      </div>
      {txs.length === 0 ? (
        <div style={{ padding: 32, textAlign: "center" }}>
          <p style={{ fontSize: 13, color: "var(--muted)" }}>Tidak ada transaksi.</p>
        </div>
      ) : (
        txs.map((tx) => (
          <div
            key={tx.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 16px",
              borderBottom: "1px solid var(--border)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0, width: 58 }}>
              <CalendarDays style={{ width: 11, height: 11, color: "var(--muted)" }} />
              <span style={{ fontSize: 11, color: "var(--text2)" }}>{fmtDate(tx.date)}</span>
            </div>
            <CategoryBadge cat={tx.category} />
            <span style={{ flex: 1, fontSize: 12, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {tx.note || tx.category}
            </span>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                flexShrink: 0,
                fontVariantNumeric: "tabular-nums",
                color: tx.type === "income" ? "var(--income)" : "var(--expense)",
              }}
            >
              {tx.type === "income" ? "+" : "-"} {toRupiah(tx.amount)}
            </span>
          </div>
        ))
      )}
    </>
  );
}
