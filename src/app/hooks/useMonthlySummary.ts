import { useMemo } from "react";

export type TxType = "income" | "expense";

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  note: string;
  date: string;
}

/** Shared month key — also used in Dashboard and MobileDashboard */
export const monthKey = (iso: string) => iso.slice(0, 7);

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Ags", "Sep", "Okt", "Nov", "Des",
];

export function fmtDate(iso: string) {
  const parts = iso.split("-");
  if (parts.length < 3) return iso;
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!Number.isFinite(m) || m < 1 || m > 12) return iso;
  if (!Number.isFinite(d) || d < 1 || d > 31) return iso;
  return `${d} ${MONTHS[m - 1]}`;
}

export const toRupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

export function useMonthlySummary(transactions: Transaction[], period: string) {
  const monthTxs = useMemo(
    () => transactions.filter((t) => monthKey(t.date) === period),
    [transactions, period],
  );

  const prevPeriod = useMemo(() => {
    if (!period) return "";
    const [y, m] = period.split("-").map(Number);
    return m === 1
      ? `${y - 1}-12`
      : `${y}-${String(m - 1).padStart(2, "0")}`;
  }, [period]);

  const prevMonthTxs = useMemo(
    () => transactions.filter((t) => monthKey(t.date) === prevPeriod),
    [transactions, prevPeriod],
  );

  const income = useMemo(
    () => monthTxs.filter((t) => t.type === "income").reduce((a, b) => a + b.amount, 0),
    [monthTxs],
  );

  const expense = useMemo(
    () => monthTxs.filter((t) => t.type === "expense").reduce((a, b) => a + b.amount, 0),
    [monthTxs],
  );

  const balance = useMemo(() => income - expense, [income, expense]);

  const prevExpense = useMemo(
    () => prevMonthTxs.filter((t) => t.type === "expense").reduce((a, b) => a + b.amount, 0),
    [prevMonthTxs],
  );

  const prevIncome = useMemo(
    () => prevMonthTxs.filter((t) => t.type === "income").reduce((a, b) => a + b.amount, 0),
    [prevMonthTxs],
  );

  const daily = useMemo(() => {
    if (!period) return [];
    const [y, m] = period.split("-").map(Number);
    const days = new Date(y, m, 0).getDate();
    return Array.from({ length: days }, (_, i) => {
      const day = i + 1;
      const dayTxs = monthTxs.filter((t) => Number(t.date.slice(8, 10)) === day);
      const inc = dayTxs
        .filter((t) => t.type === "income")
        .reduce((a, b) => a + b.amount, 0);
      const exp = dayTxs
        .filter((t) => t.type === "expense")
        .reduce((a, b) => a + b.amount, 0);
      return { day, income: inc, expense: exp };
    });
  }, [monthTxs, period]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of monthTxs) {
      if (t.type !== "expense") continue;
      map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [monthTxs]);

  const totalExpense = useMemo(
    () => byCategory.reduce((a, b) => a + b[1], 0),
    [byCategory],
  );

  const recent = useMemo(
    () =>
      [...transactions]
        .sort(
          (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
        )
        .slice(0, 8),
    [transactions],
  );

  return {
    monthTxs,
    income,
    expense,
    balance,
    prevExpense,
    prevIncome,
    daily,
    byCategory,
    totalExpense,
    recent,
  };
}
