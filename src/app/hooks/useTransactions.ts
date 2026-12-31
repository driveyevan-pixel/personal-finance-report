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
  loading: boolean;
  addTransaction: (input: TransactionInput) => Promise<void>;
  updateTransaction: (id: string, input: TransactionInput) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;
}

export function useTransactions(): UseTransactionsResult {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Load all transactions on mount
  useEffect(() => {
    supabase
      .from("transactions")
      .select("*")
      .order("date", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          console.error("Supabase load error:", error.message);
          alert("Gagal load data: " + error.message);
        }
        console.log("Loaded transactions:", data);
        if (data) setTransactions(data as Transaction[]);
        setLoading(false);
      });
  }, []);

  const addTransaction = useCallback(async (input: TransactionInput) => {
    const newTx: Transaction = {
      id: crypto.randomUUID(),
      ...input,
    };
    // Optimistic update
    setTransactions((prev) => [newTx, ...prev]);
    const { error } = await supabase.from("transactions").insert(newTx);
    if (error) {
      console.error("Supabase insert error:", error.message);
      alert("Gagal simpan: " + error.message);
      // Rollback
      setTransactions((prev) => prev.filter((t) => t.id !== newTx.id));
    }
  }, []);

  const updateTransaction = useCallback(async (id: string, input: TransactionInput) => {
    // Optimistic update
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...input } : t))
    );
    const { error } = await supabase
      .from("transactions")
      .update(input)
      .eq("id", id);
    if (error) {
      console.error("Supabase update error:", error.message);
      // Re-fetch to restore correct state
      const { data } = await supabase
        .from("transactions")
        .select("*")
        .order("date", { ascending: false });
      if (data) setTransactions(data as Transaction[]);
    }
  }, []);

  const removeTransaction = useCallback(async (id: string) => {
    // Optimistic update
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id);
    if (error) {
      console.error("Supabase delete error:", error.message);
      // Re-fetch to restore correct state
      const { data } = await supabase
        .from("transactions")
        .select("*")
        .order("date", { ascending: false });
      if (data) setTransactions(data as Transaction[]);
    }
  }, []);

  return { transactions, loading, addTransaction, updateTransaction, removeTransaction };
}
