"use client";

import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell as PieCell,
} from "recharts";
import { TrendingUp, TrendingDown } from "lucide-react";
import { toRupiah } from "../hooks/useMonthlySummary";
import type { Transaction } from "../hooks/useMonthlySummary";
import { useDailyExpenseChart, type ChartRange } from "../hooks/useDailyExpenseChart";

// ─── Color maps ───────────────────────────────────────────────────────────────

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

export const CAT_COLOR_LIST = [
  "#D96B27","#C8A020","#1E8A48","#3B82C4",
  "#9050C0","#B87010","#5A9080","#907868",
];

// ─── Badge vars map ───────────────────────────────────────────────────────────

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

export function CategoryBadge({ cat }: { cat: string }) {
  const varName = BADGE_VARS[cat];
  return (
    <span style={{
      display: "inline-block",
      borderRadius: 99,
      padding: "2px 10px",
      fontSize: 11,
      fontWeight: 600,
      whiteSpace: "nowrap",
      backgroundColor: varName ? `var(${varName}-bg)` : "var(--surface)",
      color: varName ? `var(${varName}-fg)` : "var(--muted)",
    }}>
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

export function SummaryCard({ label, value, change, variant }: {
  label: string; value: string; change?: string;
  variant: "income" | "expense" | "balance";
}) {
  const isBalance = variant === "balance";
  const isIncome  = variant === "income";

  if (isBalance) {
    return (
      <div style={{
        borderRadius: 16, padding: "20px 22px",
        background: "linear-gradient(135deg, #2D1A0E 0%, #1A0E06 100%)",
        boxShadow: "0 4px 20px rgba(45,26,14,0.5)",
        display: "flex", alignItems: "center", gap: 14,
      }}>
        <div style={{
          width: 42, height: 42, borderRadius: 12, flexShrink: 0,
          backgroundColor: "rgba(255,255,255,0.10)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="rgba(245,238,228,0.9)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="7" width="20" height="14" rx="2"/>
            <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>
            <line x1="12" y1="12" x2="12" y2="15"/>
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 11, color: "rgba(245,238,228,0.60)", marginBottom: 3, fontWeight: 500 }}>{label}</p>
          <p style={{ fontSize: 22, fontWeight: 700, color: "#F5EEE4", fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>{value}</p>
        </div>
        {change && (
          <span style={{
            fontSize: 11, fontWeight: 700, flexShrink: 0,
            color: "rgba(245,238,228,0.9)",
            backgroundColor: "rgba(255,255,255,0.12)",
            padding: "4px 10px", borderRadius: 99,
          }}>{change}</span>
        )}
      </div>
    );
  }

  const iconColor = isIncome ? "var(--income)" : "var(--expense)";
  const bgColor   = isIncome ? "var(--income-bg)" : "var(--expense-bg)";
  const valColor  = isIncome ? "var(--income)" : "var(--expense)";
  const isUp      = change?.startsWith("▲");

  return (
    <div style={{
      borderRadius: 16, padding: "20px 22px",
      backgroundColor: "var(--card)",
      border: "1px solid var(--border)",
      boxShadow: "var(--shadow-sm)",
      display: "flex", alignItems: "center", gap: 14,
    }}>
      <div style={{
        width: 42, height: 42, borderRadius: 12, flexShrink: 0,
        backgroundColor: bgColor,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {isIncome
          ? <TrendingUp style={{ width: 20, height: 20, color: iconColor }} />
          : <TrendingDown style={{ width: 20, height: 20, color: iconColor }} />
        }
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 11, color: "var(--muted)", marginBottom: 3, fontWeight: 500 }}>{label}</p>
        <p style={{ fontSize: 22, fontWeight: 700, color: valColor, fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>{value}</p>
      </div>
      {change && (
        <span style={{
          fontSize: 11, fontWeight: 700, flexShrink: 0,
          color: isUp ? "var(--income)" : "var(--expense)",
          backgroundColor: isUp ? "var(--income-bg)" : "var(--expense-bg)",
          padding: "4px 10px", borderRadius: 99,
        }}>{change}</span>
      )}
    </div>
  );
}

// ─── DailyExpenseChart ────────────────────────────────────────────────────────

export function DailyExpenseChart({ transactions, theme }: {
  transactions: Transaction[]; theme: "light" | "dark";
}) {
  const chart = useDailyExpenseChart(transactions);
  const hasData = chart.points.some((p) => p.expense > 0);
  const diff = chart.totalExpense - chart.prevTotalExpense;
  const tickInterval = chart.points.length > 14 ? Math.ceil(chart.points.length / 10) - 1 : 0;

  const RANGE_OPTS: { key: ChartRange; label: string }[] = [
    { key: "7d",     label: "7 Hari"  },
    { key: "30d",    label: "30 Hari" },
    { key: "custom", label: "Tanggal" },
  ];

  return (
    <div style={{
      backgroundColor: "var(--card)",
      border: "1px solid var(--border)",
      borderRadius: 16,
      boxShadow: "var(--shadow-sm)",
      padding: "20px 22px 18px",
    }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
        {/* Left */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 8,
              backgroundColor: "var(--accent-dim)",
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6"  y1="20" x2="6"  y2="14"/>
              </svg>
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>Pengeluaran Harian</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 26, fontWeight: 700, color: "var(--text)", fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
              {toRupiah(chart.totalExpense)}
            </span>
            {chart.diffPct !== null && (
              <span style={{
                fontSize: 11, fontWeight: 700,
                padding: "3px 9px", borderRadius: 99,
                backgroundColor: diff >= 0 ? "var(--expense-bg)" : "var(--income-bg)",
                color: diff >= 0 ? "var(--expense)" : "var(--income)",
              }}>
                {diff >= 0 ? "▲" : "▼"} {Math.abs(chart.diffPct)}%
              </span>
            )}
          </div>
          {chart.prevTotalExpense > 0 && (
            <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 3 }}>
              Periode sebelumnya: {toRupiah(chart.prevTotalExpense)}
            </p>
          )}
        </div>
        {/* Range pills */}
        <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {RANGE_OPTS.map(({ key, label }) => {
            const active = chart.range === key;
            return (
              <button key={key} type="button" onClick={() => chart.setRange(key)} style={{
                borderRadius: 99, padding: "5px 12px",
                fontSize: 11, fontWeight: 600,
                border: active ? "none" : "1px solid var(--border)",
                cursor: "pointer",
                backgroundColor: active ? "var(--accent)" : "var(--surface)",
                color: active ? "#fff" : "var(--text2)",
                transition: "all 0.15s",
              }}>
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom date inputs */}
      {chart.range === "custom" && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <input type="date" value={chart.customFrom} onChange={(e) => chart.setCustomFrom(e.target.value)}
            style={{ borderRadius: 10, padding: "6px 10px", fontSize: 12, outline: "none", backgroundColor: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }} />
          <span style={{ fontSize: 12, color: "var(--muted)" }}>–</span>
          <input type="date" value={chart.customTo} onChange={(e) => chart.setCustomTo(e.target.value)}
            style={{ borderRadius: 10, padding: "6px 10px", fontSize: 12, outline: "none", backgroundColor: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }} />
        </div>
      )}

      {/* Chart */}
      <div style={{ height: 200 }}>
        {!hasData ? (
          <div style={{
            height: "100%", display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", gap: 8,
            borderRadius: 12, border: "1px dashed var(--border2)",
          }}>
            <TrendingUp style={{ width: 28, height: 28, color: "var(--muted)" }} />
            <p style={{ fontSize: 13, color: "var(--muted)" }}>Belum ada data pengeluaran.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chart.points} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="dailyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="var(--chart-line)" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="var(--chart-line)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--chart-tick)" }} axisLine={false} tickLine={false} interval={tickInterval} />
              <YAxis tickFormatter={toShort} tick={{ fontSize: 11, fill: "var(--chart-tick)" }} axisLine={false} tickLine={false} width={44} />
              <Tooltip
                content={(props) => {
                  if (!props.active || !props.payload?.length) return null;
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  const d = (props.payload[0] as any).payload as { fullLabel: string; expense: number; txCount: number };
                  return (
                    <div style={{
                      borderRadius: 12, padding: "10px 14px",
                      backgroundColor: theme === "dark" ? "#1E1814" : "#fff",
                      border: "1px solid var(--border)",
                      boxShadow: "var(--shadow-md)",
                      fontSize: 12, color: "var(--text)",
                    }}>
                      <p style={{ fontWeight: 700, marginBottom: 3 }}>{toRupiah(d.expense)}</p>
                      <p style={{ color: "var(--muted)", marginBottom: 2 }}>{d.fullLabel}</p>
                      <p style={{ color: "var(--muted)" }}>{d.txCount === 0 ? "Tidak ada transaksi" : `${d.txCount} transaksi`}</p>
                    </div>
                  );
                }}
                cursor={{ stroke: "var(--chart-line)", strokeWidth: 1, strokeDasharray: "4 4" }}
              />
              <Area type="monotone" dataKey="expense"
                stroke="var(--chart-line)" strokeWidth={2.5}
                fill="url(#dailyGrad)"
                dot={{ fill: "var(--chart-line)", r: 3, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: "var(--chart-line)", stroke: "#fff", strokeWidth: 2 }}
                isAnimationActive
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
    <div style={{
      borderRadius: 16, padding: "18px 20px",
      backgroundColor: "var(--card)",
      border: "1px solid var(--border)",
      boxShadow: "var(--shadow-sm)",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <TrendingDown style={{ width: 14, height: 14, color: "var(--accent)" }} />
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>Kategori Pengeluaran</span>
        </div>
        <MonthSelect value={period} months={months} onChange={onPeriodChange} />
      </div>

      {byCategory.length === 0 ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "32px 0", gap: 8 }}>
          <div style={{ width: 72, height: 72, borderRadius: "50%", backgroundColor: "var(--surface)" }} />
          <p style={{ fontSize: 12, color: "var(--muted)" }}>Belum ada data pengeluaran</p>
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {/* Donut */}
          <div style={{ position: "relative", flexShrink: 0 }}>
            <PieChart width={140} height={140}>
              <Pie data={pieData} cx={66} cy={66} innerRadius={40} outerRadius={64} paddingAngle={2} dataKey="value" strokeWidth={0}>
                {pieData.map((entry, idx) => (
                  <PieCell key={entry.name} fill={CAT_COLORS[entry.name] ?? CAT_COLOR_LIST[idx % CAT_COLOR_LIST.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v: unknown) => [`Rp ${Number(v).toLocaleString("id-ID")}`, "Pengeluaran"]} contentStyle={{ fontSize: 11, borderRadius: 8 }} />
            </PieChart>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text)", fontVariantNumeric: "tabular-nums", textAlign: "center", lineHeight: 1.2 }}>
                {toRupiah(totalExpense)}
              </span>
              <span style={{ fontSize: 10, color: "var(--muted)" }}>Total</span>
            </div>
          </div>
          {/* Legend */}
          <ul style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7, minWidth: 0, margin: 0, padding: 0, listStyle: "none" }}>
            {byCategory.slice(0, 6).map(([name, value], idx) => {
              const color = CAT_COLORS[name] ?? CAT_COLOR_LIST[idx % CAT_COLOR_LIST.length];
              const pct = totalExpense > 0 ? Math.round((value / totalExpense) * 100) : 0;
              return (
                <li key={name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", flexShrink: 0, backgroundColor: color }} />
                    <span style={{ fontSize: 12, color: "var(--text2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
                  </span>
                  <span style={{ fontSize: 12, color: "var(--muted)", flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{pct}%</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
