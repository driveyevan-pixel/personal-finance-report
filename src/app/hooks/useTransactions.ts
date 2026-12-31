import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { Transaction, TxType } from "./useMonthlySummary";

const STORAGE_KEY = "keuangan-transactions";

function isTxType(value: unknown): value is TxType {
  return value === "income" || value === "expense";
}

function isTransaction(value: unknown): value is Transaction {
  if (typeof value !== "object" || value === null) return false;
  const tx = value as Record<string, unknown>;
  return (
    typeof tx.id === "string" &&
    isTxType(tx.type) &&
    typeof tx.amount === "number" &&
    Number.isFinite(tx.amount) &&
    typeof tx.category === "string" &&
    typeof tx.note === "string" &&
    typeof tx.date === "string"
  );
}

function parseTransactions(raw: string): Transaction[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isTransaction);
  } catch {
    return [];
  }
}

export function useTransactions(): [
  Transaction[],
  Dispatch<SetStateAction<Transaction[]>>,
] {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    if (typeof window === "undefined") return [];
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? parseTransactions(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }, [transactions]);

  return [transactions, setTransactions];
}
