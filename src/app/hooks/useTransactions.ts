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
  error: string | null;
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
  const [error, setError] = useState<string | null>(null);

  const fetchActive = useCallback(async () => {
    const { data, error: err } = await supabase
      .from("transactions")
      .select("*")
      .is("archived_month", null)
      .order("date", { ascending: false });
    if (err) {
      console.error("Supabase load error:", err.message);
      setError("Gagal memuat transaksi. Periksa koneksi internet.");
      return;
    }
    if (data) setTransactions(data as Transaction[]);
  }, []);

  const fetchArchivedMonths = useCallback(async () => {
    const { data, error: err } = await supabase
      .from("transactions")
      .select("archived_month")
      .not("archived_month", "is", null);
    if (err) {
      console.error("Supabase archived months error:", err.message);
      return;
    }
    if (data) {
      const months = [
        ...new Set(
          data
            .map((r: { archived_month: string | null }) => r.archived_month)
            .filter((m): m is string => typeof m === "string" && m.length > 0),
        ),
      ]
        .sort()
        .reverse();
      setArchivedMonths(months);
    }
  }, []);

  useEffect(() => {
    setError(null);
    Promise.all([fetchActive(), fetchArchivedMonths()]).finally(() => setLoading(false));
  }, [fetchActive, fetchArchivedMonths]);

  const addTransaction = useCallback(async (input: TransactionInput) => {
    const newTx: Transaction = { id: crypto.randomUUID(), ...input };
    setTransactions((prev) => [newTx, ...prev]);
    const { error: err } = await supabase.from("transactions").insert(newTx);
    if (err) {
      console.error("Supabase insert error:", err.message);
      setError("Gagal menyimpan transaksi. Coba lagi.");
      setTransactions((prev) => prev.filter((t) => t.id !== newTx.id));
    }
  }, []);

  const updateTransaction = useCallback(async (id: string, input: TransactionInput) => {
    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...input } : t)));
    const { error: err } = await supabase.from("transactions").update(input).eq("id", id);
    if (err) {
      console.error("Supabase update error:", err.message);
      setError("Gagal mengubah transaksi. Coba lagi.");
      await fetchActive();
    }
  }, [fetchActive]);

  const removeTransaction = useCallback(async (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    const { error: err } = await supabase.from("transactions").delete().eq("id", id);
    if (err) {
      console.error("Supabase delete error:", err.message);
      setError("Gagal menghapus transaksi. Coba lagi.");
      await fetchActive();
    }
  }, [fetchActive]);

  const archiveMonth = useCallback(async (month: string) => {
    const { error: err } = await supabase
      .from("transactions")
      .update({ archived_month: month })
      .like("date", `${month}%`)
      .is("archived_month", null);
    if (err) {
      console.error("Supabase archive error:", err.message);
      setError("Gagal mengarsipkan bulan. Coba lagi.");
      return;
    }
    setTransactions((prev) => prev.filter((t) => !t.date.startsWith(month)));
    setArchivedMonths((prev) => [month, ...prev.filter((m) => m !== month)]);
  }, []);

  const getArchivedTransactions = useCallback(async (month: string): Promise<Transaction[]> => {
    const { data, error: err } = await supabase
      .from("transactions")
      .select("*")
      .eq("archived_month", month)
      .order("date", { ascending: false });
    if (err) {
      console.error("Supabase get archived error:", err.message);
      return [];
    }
    return (data as Transaction[]) ?? [];
  }, []);

  return {
    transactions,
    archivedMonths,
    loading,
    error,
    addTransaction,
    updateTransaction,
    removeTransaction,
    archiveMonth,
    getArchivedTransactions,
  };
}
