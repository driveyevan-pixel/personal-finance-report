import { useEffect, useMemo, useState } from "react";
import type { Transaction } from "./useMonthlySummary";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ChartRange = "7d" | "30d" | "month" | "custom";

export interface DailyPoint {
  date: string;        // "YYYY-MM-DD"
  label: string;       // "31 Des"
  fullLabel: string;   // "Rabu, 31 Desember 2026"
  expense: number;
  txCount: number;
}

export interface DailyChartResult {
  range: ChartRange;
  setRange: (r: ChartRange) => void;
  customFrom: string;
  customTo: string;
  setCustomFrom: (d: string) => void;
  setCustomTo: (d: string) => void;
  points: DailyPoint[];
  totalExpense: number;
  prevTotalExpense: number;
  diffPct: number | null;
  fromDate: string;
  toDate: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const MONTHS_SHORT = [
  "Jan","Feb","Mar","Apr","Mei","Jun",
  "Jul","Ags","Sep","Okt","Nov","Des",
];

function shortLabel(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS_SHORT[Number(m) - 1]}`;
}

function fullLabel(iso: string): string {
  // Avoid timezone issues by parsing as local midnight
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

/** Returns "YYYY-MM-DD" of today in local time */
function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Offset an ISO date string by N days */
function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d + n);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Start of month of a given ISO date */
function startOfMonth(iso: string): string {
  return iso.slice(0, 8) + "01";
}

/** All dates from `from` to `to` inclusive */
function dateRange(from: string, to: string): string[] {
  if (!from || !to || from > to) return [];
  const out: string[] = [];
  let cur = from;
  while (cur <= to) { out.push(cur); cur = addDays(cur, 1); }
  return out;
}

function buildPoints(txs: Transaction[], from: string, to: string): DailyPoint[] {
  if (!from || !to) return [];
  const byDate: Record<string, { expense: number; count: number }> = {};
  for (const tx of txs) {
    if (tx.type !== "expense") continue;
    if (tx.date < from || tx.date > to) continue;
    const e = byDate[tx.date] ?? { expense: 0, count: 0 };
    e.expense += tx.amount;
    e.count += 1;
    byDate[tx.date] = e;
  }
  return dateRange(from, to).map((date) => ({
    date,
    label: shortLabel(date),
    fullLabel: fullLabel(date),
    expense: byDate[date]?.expense ?? 0,
    txCount: byDate[date]?.count ?? 0,
  }));
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useDailyExpenseChart(transactions: Transaction[]): DailyChartResult {
  const [range, setRange] = useState<ChartRange>("7d");

  // SSR-safe: start with empty strings, populate after mount
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo]     = useState("");
  const [todayStr, setTodayStr]     = useState("");

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const tod = localToday();
    setTodayStr(tod);
    setCustomFrom(addDays(tod, -6));
    setCustomTo(tod);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const { fromDate, toDate } = useMemo(() => {
    // Before mount todayStr is empty — return empty range so points = []
    if (!todayStr) return { fromDate: "", toDate: "" };
    if (range === "7d")    return { fromDate: addDays(todayStr, -6),  toDate: todayStr };
    if (range === "30d")   return { fromDate: addDays(todayStr, -29), toDate: todayStr };
    if (range === "month") return { fromDate: startOfMonth(todayStr), toDate: todayStr };
    if (!customFrom || !customTo) return { fromDate: "", toDate: "" };
    const [a, b] = customFrom <= customTo
      ? [customFrom, customTo]
      : [customTo, customFrom];
    return { fromDate: a, toDate: b };
  }, [range, customFrom, customTo, todayStr]);

  const points = useMemo(
    () => buildPoints(transactions, fromDate, toDate),
    [transactions, fromDate, toDate],
  );

  const totalExpense = useMemo(
    () => points.reduce((s, p) => s + p.expense, 0),
    [points],
  );

  // Previous period — same length, immediately before fromDate
  const prevTotalExpense = useMemo(() => {
    if (!fromDate || !toDate) return 0;
    const len = dateRange(fromDate, toDate).length;
    if (len === 0) return 0;
    const prevTo   = addDays(fromDate, -1);
    const prevFrom = addDays(prevTo, -(len - 1));
    return buildPoints(transactions, prevFrom, prevTo).reduce((s, p) => s + p.expense, 0);
  }, [transactions, fromDate, toDate]);

  const diffPct = useMemo(() => {
    if (prevTotalExpense === 0) return null;
    return Math.round(((totalExpense - prevTotalExpense) / prevTotalExpense) * 100);
  }, [totalExpense, prevTotalExpense]);

  return {
    range, setRange,
    customFrom, customTo, setCustomFrom, setCustomTo,
    points, totalExpense, prevTotalExpense, diffPct,
    fromDate, toDate,
  };
}
