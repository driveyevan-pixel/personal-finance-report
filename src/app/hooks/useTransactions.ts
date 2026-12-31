import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Transaction, TxType } from "./useMonthlySummary";

export interface TransactionInput {
  type: TxType;
  amount: number;
  category: string;
  note: string;
  date: string;
}

export interface UseTransactionsResult {
  transactions: Transaction[];
  archivedMonths: string[];
  loading: boolean;
  addTransaction: (input: TransactionInput) => Promise<void>;
  updateTransaction: (id: string, input: TransactionInput) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;
  archiveMonth: (month: string) => Promise<void>;
  getArchivedTransactions: (month: string) => Promise<Transaction[]>;
}

export function useTransactions(): UseTransactionsResult {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [archivedMonths, setArchivedMonths] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActive = useCallback(async () => {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .is("archived_month", null)
      .order("date", { ascending: false });
    if (error) console.error("Supabase load error:", error.message);
    if (data) setTransactions(data as Transaction[]);
  }, []);

  const fetchArchivedMonths = useCallback(async () => {
    const { data, error } = await supabase
      .from("transactions")
      .select("archived_month")
      .not("archived_month", "is", null);
    if (error) console.error("Supabase archived months error:", error.message);
    if (data) {
      const months = [...new Set(data.map((r: { archived_month: string }) => r.archived_month))].sort().reverse();
      setArchivedMonths(months);
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchActive(), fetchArchivedMonths()]).finally(() => setLoading(false));
  }, [fetchActive, fetchArchivedMonths]);

  const addTransaction = useCallback(async (input: TransactionInput) => {
    const newTx: Transaction = { id: crypto.randomUUID(), ...input };
    setTransactions((prev) => [newTx, ...prev]);
    const { error } = await supabase.from("transactions").insert(newTx);
    if (error) {
      console.error("Supabase insert error:", error.message);
      setTransactions((prev) => prev.filter((t) => t.id !== newTx.id));
    }
  }, []);

  const updateTransaction = useCallback(async (id: string, input: TransactionInput) => {
    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...input } : t)));
    const { error } = await supabase.from("transactions").update(input).eq("id", id);
    if (error) {
      console.error("Supabase update error:", error.message);
      await fetchActive();
    }
  }, [fetchActive]);

  const removeTransaction = useCallback(async (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) {
      console.error("Supabase delete error:", error.message);
      await fetchActive();
    }
  }, [fetchActive]);

  const archiveMonth = useCallback(async (month: string) => {
    // Update all transactions of that month
    const { error } = await supabase
      .from("transactions")
      .update({ archived_month: month })
      .like("date", `${month}%`)
      .is("archived_month", null);
    if (error) {
      console.error("Supabase archive error:", error.message);
      return;
    }
    // Remove archived transactions from active list
    setTransactions((prev) => prev.filter((t) => !t.date.startsWith(month)));
    // Add month to archived list
    setArchivedMonths((prev) => [month, ...prev.filter((m) => m !== month)]);
  }, []);

  const getArchivedTransactions = useCallback(async (month: string): Promise<Transaction[]> => {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .eq("archived_month", month)
      .order("date", { ascending: false });
    if (error) {
      console.error("Supabase get archived error:", error.message);
      return [];
    }
    return (data as Transaction[]) ?? [];
  }, []);

  return {
    transactions,
    archivedMonths,
    loading,
    addTransaction,
    updateTransaction,
    removeTransaction,
    archiveMonth,
    getArchivedTransactions,
  };
}
