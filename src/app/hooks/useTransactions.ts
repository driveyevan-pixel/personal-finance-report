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
  clearError: () => void;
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

  const clearError = useCallback(() => setError(null), []);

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
    setError(null);
    if (data) setTransactions(data as Transaction[]);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [activeRes, archivedRes] = await Promise.all([
        supabase
          .from("transactions")
          .select("*")
          .is("archived_month", null)
          .order("date", { ascending: false }),
        supabase
          .from("transactions")
          .select("archived_month")
          .not("archived_month", "is", null),
      ]);
      if (!active) return;

      if (activeRes.error) {
        console.error("Supabase load error:", activeRes.error.message);
        setError("Gagal memuat transaksi. Periksa koneksi internet.");
      } else if (activeRes.data) {
        setTransactions(activeRes.data as Transaction[]);
      }

      if (archivedRes.error) {
        console.error("Supabase archived months error:", archivedRes.error.message);
      } else if (archivedRes.data) {
        const months = [
          ...new Set(
            archivedRes.data
              .map((r: { archived_month: string | null }) => r.archived_month)
              .filter((m): m is string => typeof m === "string" && m.length > 0),
          ),
        ]
          .sort()
          .reverse();
        setArchivedMonths(months);
      }

      setLoading(false);
    };

    void load();
    return () => {
      active = false;
    };
  }, []);

  const addTransaction = useCallback(async (input: TransactionInput) => {
    setError(null);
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
    setError(null);
    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...input } : t)));
    const { error: err } = await supabase.from("transactions").update(input).eq("id", id);
    if (err) {
      console.error("Supabase update error:", err.message);
      setError("Gagal mengubah transaksi. Coba lagi.");
      await fetchActive();
    }
  }, [fetchActive]);

  const removeTransaction = useCallback(async (id: string) => {
    setError(null);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    const { error: err } = await supabase.from("transactions").delete().eq("id", id);
    if (err) {
      console.error("Supabase delete error:", err.message);
      setError("Gagal menghapus transaksi. Coba lagi.");
      await fetchActive();
    }
  }, [fetchActive]);

  const archiveMonth = useCallback(async (month: string) => {
    setError(null);
    const { data, error: err } = await supabase
      .from("transactions")
      .update({ archived_month: month })
      .like("date", `${month}%`)
      .is("archived_month", null)
      .select("id");
    if (err) {
      console.error("Supabase archive error:", err.message);
      setError("Gagal mengarsipkan bulan. Coba lagi.");
      return;
    }
    setTransactions((prev) => prev.filter((t) => !t.date.startsWith(month)));
    if (data && data.length > 0) {
      setArchivedMonths((prev) => [month, ...prev.filter((m) => m !== month)]);
    }
  }, []);

  const getArchivedTransactions = useCallback(async (month: string): Promise<Transaction[]> => {
    const { data, error: err } = await supabase
      .from("transactions")
      .select("*")
      .eq("archived_month", month)
      .order("date", { ascending: false });
    if (err) {
      console.error("Supabase get archived error:", err.message);
      setError("Gagal memuat data arsip.");
      return [];
    }
    return (data as Transaction[]) ?? [];
  }, []);

  return {
    transactions,
    archivedMonths,
    loading,
    error,
    clearError,
    addTransaction,
    updateTransaction,
    removeTransaction,
    archiveMonth,
    getArchivedTransactions,
  };
}
