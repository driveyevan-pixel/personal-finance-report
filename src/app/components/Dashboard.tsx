"use client";

import { useEffect, useRef, useState } from "react";
import {
  Moon, Sun, Plus, Pencil, Trash2,
  MoreHorizontal, CalendarDays,
} from "lucide-react";
import { AiAssistantCard } from "./AiAssistantCard";
import { useTheme } from "./ThemeProvider";
import { useIsMobile } from "../hooks/useIsMobile";
import MobileDashboard from "./MobileDashboard";
import {
  SummaryCard,
  DailyExpenseChart,
  ExpensesCategoryCard,
  CategoryBadge,
  MonthSelect,
  MonthOption,
  monthsList,
} from "./shared";
import {
  fmtDate,
  toRupiah,
  useMonthlySummary,
  type Transaction,
  type TxType,
} from "../hooks/useMonthlySummary";
import { useTransactions } from "../hooks/useTransactions";
import type { TransactionInput } from "../hooks/useTransactions";

const CATEGORIES: Record<TxType, string[]> = {
  income: ["Gaji", "Allowance", "Business", "Gift", "Lainnya"],
  expense: ["Makanan", "Transport", "Belanja", "Hiburan", "Kesehatan", "Lainnya"],
};

const monthKey = (iso: string) => iso.slice(0, 7);

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Dashboard root
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export default function Dashboard() {
  const { theme, toggleTheme } = useTheme();
  const isMobile = useIsMobile();
  const { transactions, archivedMonths, addTransaction, updateTransaction, removeTransaction, archiveMonth, getArchivedTransactions } = useTransactions();

  const [txType, setTxType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [formError, setFormError] = useState("");
  const [period, setPeriod] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [todayLabel, setTodayLabel] = useState("");
  const [months, setMonths] = useState<MonthOption[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [mounted, setMounted] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const now = new Date();
    const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    setDate(d);
    setPeriod(monthKey(d));
    setMonths(monthsList());
    setTodayLabel(
      new Date().toLocaleDateString("id-ID", {
        weekday: "long", day: "numeric", month: "long", year: "numeric",
      }),
    );
    setMounted(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const summary = useMonthlySummary(transactions, period);

  const resetForm = () => {
    setEditingId(null);
    setTxType("expense");
    setAmount("");
    setCategory("");
    setNote("");
    const _now = new Date();
    setDate(`${_now.getFullYear()}-${String(_now.getMonth() + 1).padStart(2, "0")}-${String(_now.getDate()).padStart(2, "0")}`);
    setFormError("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount.replace(/[^\d]/g, ""));
    if (!Number.isFinite(value) || value <= 0) { setFormError("Masukkan jumlah yang valid."); return; }
    if (!category) { setFormError("Pilih kategori."); return; }
    if (!date) { setFormError("Pilih tanggal."); return; }
    const input: TransactionInput = { type: txType, amount: value, category, note, date };
    if (editingId) {
      void updateTransaction(editingId, input);
    } else {
      void addTransaction(input);
    }
    resetForm();
    setShowModal(false);
  };

  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id); setTxType(tx.type); setAmount(String(tx.amount));
    setCategory(tx.category); setNote(tx.note); setDate(tx.date);
    setFormError(""); setShowModal(true);
  };

  const remove = (id: string) => {
    void removeTransaction(id);
    if (editingId === id) resetForm();
  };

  const changeType = (next: TxType) => { setTxType(next); setCategory(""); };

  if (!mounted) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "var(--bg)" }}>
        <div style={{
          height: 60, borderBottom: "1px solid var(--border)",
          backgroundColor: "var(--bg)", display: "flex", alignItems: "center",
          padding: "0 28px", gap: 10,
        }}>
          <div style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: "var(--surface)" }} />
          <div style={{ width: 100, height: 14, borderRadius: 6, backgroundColor: "var(--surface)" }} />
        </div>
      </div>
    );
  }

  if (isMobile) return <MobileDashboard />;

  return (
    <div style={{ backgroundColor: "var(--bg)", color: "var(--text)", minHeight: "100vh" }}>
      <TopBar todayLabel={todayLabel} theme={theme} onToggleTheme={toggleTheme}
        onAddTx={() => { resetForm(); setShowModal(true); }} />

      <main style={{ maxWidth: 1440, margin: "0 auto", padding: "20px 28px 48px" }}>

        {/* Row 1 â€” 3 summary cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 16 }}>
          <SummaryCard label="Pemasukan" value={toRupiah(summary.income)}
            change={summary.prevIncome > 0
              ? `â–² ${Math.abs(Math.round(((summary.income - summary.prevIncome) / summary.prevIncome) * 100))}%`
              : undefined}
            variant="income" />
          <SummaryCard label="Pengeluaran" value={toRupiah(summary.expense)}
            change={summary.prevExpense > 0
              ? `â–² ${Math.abs(Math.round(((summary.expense - summary.prevExpense) / summary.prevExpense) * 100))}%`
              : undefined}
            variant="expense" />
          <SummaryCard label="Saldo" value={toRupiah(summary.balance)} variant="balance" />
        </div>

        {/* Row 2 â€” Chart (wider) + Quick form */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 14, marginBottom: 16, alignItems: "start" }}>
          <DailyExpenseChart transactions={transactions} theme={theme} />
          <QuickForm
            txType={txType} setTxType={changeType}
            amount={amount} setAmount={setAmount}
            category={category} setCategory={setCategory}
            note={note} setNote={setNote}
            date={date} setDate={setDate}
            error={formError} submit={submit}
            editingId={editingId} onCancel={resetForm}
          />
        </div>

        {/* Row 3 â€” Category + AI + History */}
        <div style={{ display: "grid", gridTemplateColumns: "280px 1fr 1fr", gap: 14, alignItems: "start" }}>
          <ExpensesCategoryCard
            byCategory={summary.byCategory} totalExpense={summary.totalExpense}
            period={period} months={months} onPeriodChange={setPeriod} />
          <AiAssistantCard
            income={summary.income} expense={summary.expense} balance={summary.balance}
            byCategory={summary.byCategory} transactions={transactions} period={period} />
          <HistoryCard
            allTransactions={transactions} period={period}
            months={months} onPeriodChange={setPeriod}
            onEdit={startEdit} onRemove={remove}
            onArchive={(month) => {
              if (confirm(`Arsipkan semua transaksi ${month}? Bulan ini akan direset ke 0.`)) {
                void archiveMonth(month);
              }
            }}
            onShowArchive={() => setShowArchive(true)}
            archivedMonths={archivedMonths}
          />
        </div>
      </main>

      {showModal && (
        <TxModal
          txType={txType} setTxType={changeType}
          amount={amount} setAmount={setAmount}
          category={category} setCategory={setCategory}
          note={note} setNote={setNote}
          date={date} setDate={setDate}
          error={formError} submit={submit}
          editingId={editingId} onCancel={() => { resetForm(); setShowModal(false); }} />
      )}

      {showArchive && (
        <ArchiveModal
          archivedMonths={archivedMonths}
          getArchivedTransactions={getArchivedTransactions}
          onClose={() => setShowArchive(false)}
        />
      )}
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// TopBar
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function TopBar({ todayLabel, theme, onToggleTheme, onAddTx }: {
  todayLabel: string; theme: "light" | "dark";
  onToggleTheme: () => void; onAddTx: () => void;
}) {
  return (
    <header style={{
      position: "sticky", top: 0, zIndex: 40,
      borderBottom: "1px solid var(--border)",
      backgroundColor: "color-mix(in srgb, var(--bg) 92%, transparent)",
      backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
    }}>
      <div style={{
        maxWidth: 1440, margin: "0 auto", padding: "0 28px",
        height: 60, display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        {/* Logo + date */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 10,
            backgroundColor: "var(--accent-btn)", color: "#fff",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16, fontWeight: 700, flexShrink: 0,
          }}>K</div>
          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.3px" }}>
            KeuanganKu
          </span>
          {todayLabel && (
            <span style={{ fontSize: 12, color: "var(--text2)", marginLeft: 6 }}>{todayLabel}</span>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button type="button" onClick={onAddTx} style={{
            display: "flex", alignItems: "center", gap: 7,
            borderRadius: 99, padding: "9px 20px",
            backgroundColor: "var(--accent-btn)", color: "#fff",
            fontSize: 13, fontWeight: 600, border: "none", cursor: "pointer",
          }}>
            <Plus style={{ width: 14, height: 14 }} />
            Tambah Transaksi
          </button>
          <button type="button" onClick={onToggleTheme} aria-label="Ganti tema" style={{
            width: 38, height: 38, borderRadius: 99,
            display: "flex", alignItems: "center", justifyContent: "center",
            backgroundColor: "var(--surface)", border: "1px solid var(--border)",
            color: "var(--text2)", cursor: "pointer",
          }}>
            {theme === "dark" ? <Sun style={{ width: 16, height: 16 }} /> : <Moon style={{ width: 16, height: 16 }} />}
          </button>
        </div>
      </div>
    </header>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Quick Transaction Form  (matches screenshot â€” icon inputs, terracotta button)
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function QuickForm({ txType, setTxType, amount, setAmount, category, setCategory,
  note, setNote, date, setDate, error, submit, editingId, onCancel }: {
  txType: TxType; setTxType: (t: TxType) => void;
  amount: string; setAmount: (v: string) => void;
  category: string; setCategory: (v: string) => void;
  note: string; setNote: (v: string) => void;
  date: string; setDate: (v: string) => void;
  error: string; submit: (e: React.FormEvent) => void;
  editingId: string | null; onCancel: () => void;
}) {
  // Input style: white bg, clean border â€” matches screenshot
  const inp: React.CSSProperties = {
    width: "100%", outline: "none",
    backgroundColor: "var(--card)",
    border: "1px solid var(--border)",
    color: "var(--text)", borderRadius: 12,
  };

  return (
    <div style={{
      backgroundColor: "var(--card)", border: "1px solid var(--border)",
      borderRadius: 20, padding: "20px",
      boxShadow: "var(--shadow-sm)",
    }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 16 }}>
        <div style={{
          width: 24, height: 24, borderRadius: 7, backgroundColor: "var(--accent)",
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          {/* Lightning bolt */}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
        </div>
        <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>
          {editingId ? "Ubah Transaksi" : "Transaksi Cepat"}
        </span>
      </div>

      <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {/* Type toggle */}
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4,
          backgroundColor: "var(--surface)", borderRadius: 12, padding: 4,
        }}>
          {(["income", "expense"] as TxType[]).map((t) => (
            <button key={t} type="button" onClick={() => setTxType(t)} style={{
              borderRadius: 8, padding: "9px 12px",
              fontSize: 12, fontWeight: 600, border: "none", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              ...(txType === t
                ? { backgroundColor: "var(--card)", color: t === "income" ? "var(--income)" : "var(--expense)", boxShadow: "0 1px 4px rgba(0,0,0,0.1)" }
                : { backgroundColor: "transparent", color: "var(--text2)" }),
            }}>
              <span style={{ fontSize: 13 }}>{t === "income" ? "â†‘" : "â†“"}</span>
              {t === "income" ? "Pemasukan" : "Pengeluaran"}
            </button>
          ))}
        </div>

        {/* Amount â€” "Rp 0" placeholder style */}
        <div style={{ ...inp, padding: "11px 14px", display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 14, color: "var(--muted)", fontWeight: 500, flexShrink: 0 }}>Rp</span>
          <input type="text" inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
            placeholder="0"
            style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontSize: 14, color: "var(--text)", fontVariantNumeric: "tabular-nums" }}
          />
        </div>

        {/* Category â€” folder icon + chevron */}
        <div style={{ position: "relative" }}>
          <div style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", zIndex: 1 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)}
            style={{ ...inp, padding: "11px 36px 11px 36px", fontSize: 13, appearance: "none", WebkitAppearance: "none" }}>
            <option value="">Pilih Kategori</option>
            {CATEGORIES[txType].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </div>
        </div>

        {/* Note â€” edit icon */}
        <div style={{ position: "relative" }}>
          <div style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </div>
          <input type="text" value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan (opsional)..."
            style={{ ...inp, padding: "11px 14px 11px 36px", fontSize: 13 }} />
        </div>

        {/* Date â€” calendar icon */}
        <div style={{ position: "relative" }}>
          <div style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
          </div>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
            style={{ ...inp, padding: "11px 36px 11px 36px", fontSize: 13 }} />
          <div style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
          </div>
        </div>

        {error && <p style={{ fontSize: 11, color: "var(--expense)" }}>{error}</p>}

        {/* Submit button â€” full width terracotta */}
        <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
          <button type="submit" style={{
            flex: 1, borderRadius: 12, padding: "13px",
            backgroundColor: "var(--accent-btn)", color: "#fff",
            fontSize: 13, fontWeight: 700, border: "none", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
          }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
            {editingId ? "Simpan" : "Simpan Transaksi"}
          </button>
          {editingId && (
            <button type="button" onClick={onCancel} style={{
              borderRadius: 12, padding: "13px 16px",
              backgroundColor: "var(--surface)", color: "var(--text2)",
              fontSize: 13, border: "1px solid var(--border)", cursor: "pointer",
            }}>Batal</button>
          )}
        </div>
      </form>
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Transaction History Card
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function HistoryCard({ allTransactions, period, months, onPeriodChange, onEdit, onRemove, onArchive, onShowArchive, archivedMonths }: {
  allTransactions: Transaction[]; period: string;
  months: MonthOption[]; onPeriodChange: (v: string) => void;
  onEdit: (tx: Transaction) => void; onRemove: (id: string) => void;
  onArchive: (month: string) => void;
  onShowArchive: () => void;
  archivedMonths: string[];
}) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const rows = allTransactions
    .filter((t) => t.date.startsWith(period))
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div style={{
      backgroundColor: "var(--card)", border: "1px solid var(--border)",
      borderRadius: 20, boxShadow: "var(--shadow-sm)",
      display: "flex", flexDirection: "column", minHeight: 320,
    }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "14px 18px 12px", borderBottom: "1px solid var(--border)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ fontSize: 15 }}>â‰¡</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>Riwayat Transaksi</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <MonthSelect value={period} months={months} onChange={onPeriodChange} />
          {archivedMonths.length > 0 && (
            <button type="button" onClick={onShowArchive} style={{
              fontSize: 11, padding: "5px 10px", borderRadius: 8,
              backgroundColor: "var(--surface)", border: "1px solid var(--border)",
              color: "var(--text2)", cursor: "pointer", fontWeight: 500,
            }}>&#x1F4E6; Arsip</button>
          )}
          <button type="button" onClick={() => onArchive(period)} style={{
            fontSize: 11, padding: "5px 10px", borderRadius: 8,
            backgroundColor: "var(--expense)", border: "none",
            color: "#fff", cursor: "pointer", fontWeight: 600,
          }}>Reset Bulan</button>
        </div>
      </div>

      {/* Rows */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {rows.length === 0 ? (
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: "48px 24px",
          }}>
            <p style={{ fontSize: 13, color: "var(--muted)" }}>Belum ada transaksi bulan ini.</p>
          </div>
        ) : rows.map((tx) => (
          <div key={tx.id}
            style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "10px 18px", borderBottom: "1px solid var(--border)",
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.backgroundColor = "var(--surface)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.backgroundColor = "transparent"; }}
          >
            {/* Date */}
            <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0, width: 60 }}>
              <CalendarDays style={{ width: 11, height: 11, color: "var(--muted)" }} />
              <span style={{ fontSize: 11, color: "var(--text2)", whiteSpace: "nowrap" }}>
                {fmtDate(tx.date)}
              </span>
            </div>

            {/* Badge */}
            <div style={{ flexShrink: 0 }}>
              <CategoryBadge cat={tx.category} />
            </div>

            {/* Description */}
            <span style={{
              flex: 1, fontSize: 12, color: "var(--text)",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {tx.note || tx.category}
            </span>

            {/* Amount */}
            <span style={{
              fontSize: 12, fontWeight: 700, flexShrink: 0, fontVariantNumeric: "tabular-nums",
              color: tx.type === "income" ? "var(--income)" : "var(--expense)",
            }}>
              {tx.type === "income" ? "+" : "âˆ’"} {toRupiah(tx.amount)}
            </span>

            {/* Menu */}
            <div style={{ position: "relative", flexShrink: 0 }} ref={openMenu === tx.id ? menuRef : undefined}>
              <button type="button"
                onClick={() => setOpenMenu(openMenu === tx.id ? null : tx.id)}
                style={{
                  padding: "2px 4px", borderRadius: 6, backgroundColor: "transparent",
                  border: "none", cursor: "pointer", color: "var(--muted)",
                  display: "flex", alignItems: "center",
                }}>
                <MoreHorizontal style={{ width: 14, height: 14 }} />
              </button>
              {openMenu === tx.id && (
                <div style={{
                  position: "absolute", right: 0, top: 22, zIndex: 20,
                  borderRadius: 10, padding: "4px 0", boxShadow: "var(--shadow-lg)",
                  minWidth: 100, backgroundColor: "var(--card2)", border: "1px solid var(--border2)",
                }}>
                  {[
                    { label: "Edit", icon: <Pencil style={{ width: 11, height: 11 }} />, action: () => { onEdit(tx); setOpenMenu(null); }, color: "var(--text)" },
                    { label: "Hapus", icon: <Trash2 style={{ width: 11, height: 11 }} />, action: () => { onRemove(tx.id); setOpenMenu(null); }, color: "var(--expense)" },
                  ].map(({ label, icon, action, color }) => (
                    <button key={label} type="button" onClick={action}
                      style={{
                        display: "flex", alignItems: "center", gap: 7, width: "100%",
                        padding: "8px 12px", fontSize: 12, color, backgroundColor: "transparent",
                        border: "none", cursor: "pointer", textAlign: "left",
                      }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--surface)"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent"; }}
                    >{icon} {label}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Add / Edit Modal
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function TxModal({ txType, setTxType, amount, setAmount, category, setCategory,
  note, setNote, date, setDate, error, submit, editingId, onCancel }: {
  txType: TxType; setTxType: (t: TxType) => void;
  amount: string; setAmount: (v: string) => void;
  category: string; setCategory: (v: string) => void;
  note: string; setNote: (v: string) => void;
  date: string; setDate: (v: string) => void;
  error: string; submit: (e: React.FormEvent) => void;
  editingId: string | null; onCancel: () => void;
}) {
  const fi: React.CSSProperties = {
    width: "100%", borderRadius: 10, padding: "11px 14px",
    fontSize: 13, outline: "none",
    backgroundColor: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)",
  };
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 50,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
      backgroundColor: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)",
    }} onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div style={{
        width: "100%", maxWidth: 420, borderRadius: 24, padding: 28,
        backgroundColor: "var(--card)", border: "1px solid var(--border)", boxShadow: "var(--shadow-lg)",
      }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", marginBottom: 20 }}>
          {editingId ? "Ubah Transaksi" : "Tambah Transaksi"}
        </h2>
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4,
            backgroundColor: "var(--surface)", borderRadius: 12, padding: 4,
          }}>
            {(["income", "expense"] as TxType[]).map((t) => (
              <button key={t} type="button" onClick={() => setTxType(t)} style={{
                borderRadius: 8, padding: "9px 12px", fontSize: 12, fontWeight: 600,
                border: "none", cursor: "pointer",
                ...(txType === t
                  ? { backgroundColor: "var(--card)", color: t === "income" ? "var(--income)" : "var(--expense)", boxShadow: "0 1px 4px rgba(0,0,0,0.1)" }
                  : { backgroundColor: "transparent", color: "var(--muted)" }),
              }}>
                {t === "income" ? "Pemasukan" : "Pengeluaran"}
              </button>
            ))}
          </div>
          {[
            { label: "Jumlah (IDR)", el: <input type="text" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))} placeholder="0" style={fi} /> },
            { label: "Kategori", el: <select value={category} onChange={(e) => setCategory(e.target.value)} style={fi}><option value="">Pilih kategori</option>{CATEGORIES[txType].map((c) => <option key={c} value={c}>{c}</option>)}</select> },
            { label: "Catatan", el: <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Opsional" style={fi} /> },
            { label: "Tanggal", el: <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={fi} /> },
          ].map(({ label, el }) => (
            <div key={label}>
              <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text2)", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</label>
              {el}
            </div>
          ))}
          {error && <p style={{ fontSize: 11, color: "var(--expense)" }}>{error}</p>}
          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <button type="submit" style={{
              flex: 1, borderRadius: 12, padding: "12px 20px",
              backgroundColor: "var(--accent-btn)", color: "#fff",
              fontSize: 13, fontWeight: 600, border: "none", cursor: "pointer",
            }}>{editingId ? "Simpan Perubahan" : "Tambah Transaksi"}</button>
            <button type="button" onClick={onCancel} style={{
              borderRadius: 12, padding: "12px 20px",
              backgroundColor: "var(--surface)", color: "var(--text2)",
              fontSize: 13, border: "1px solid var(--border)", cursor: "pointer",
            }}>Batal</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Archive Modal
// ─────────────────────────────────────────────────────────────────────────────

const MONTH_NAMES = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

function fmtMonth(ym: string) {
  const [y, m] = ym.split("-");
  return `${MONTH_NAMES[Number(m) - 1]} ${y}`;
}

function ArchiveModal({ archivedMonths, getArchivedTransactions, onClose }: {
  archivedMonths: string[];
  getArchivedTransactions: (month: string) => Promise<Transaction[]>;
  onClose: () => void;
}) {
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [archivedTxs, setArchivedTxs] = useState<Transaction[]>([]);
  const [loadingTxs, setLoadingTxs] = useState(false);

  const selectMonth = async (month: string) => {
    setSelectedMonth(month);
    setLoadingTxs(true);
    const txs = await getArchivedTransactions(month);
    setArchivedTxs(txs);
    setLoadingTxs(false);
  };

  const income = archivedTxs.filter((t) => t.type === "income").reduce((a, b) => a + b.amount, 0);
  const expense = archivedTxs.filter((t) => t.type === "expense").reduce((a, b) => a + b.amount, 0);

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 50,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
      backgroundColor: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)",
    }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{
        width: "100%", maxWidth: 640, maxHeight: "80vh", borderRadius: 24,
        backgroundColor: "var(--card)", border: "1px solid var(--border)",
        boxShadow: "var(--shadow-lg)", display: "flex", flexDirection: "column",
        overflow: "hidden",
      }}>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "20px 24px 16px", borderBottom: "1px solid var(--border)", flexShrink: 0,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 18 }}>&#x1F4E6;</span>
            <span style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>Arsip Transaksi</span>
          </div>
          <button type="button" onClick={onClose} style={{
            width: 32, height: 32, borderRadius: 99, border: "1px solid var(--border)",
            backgroundColor: "var(--surface)", color: "var(--text2)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16,
          }}>×</button>
        </div>
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          <div style={{ width: 180, borderRight: "1px solid var(--border)", overflowY: "auto", flexShrink: 0 }}>
            {archivedMonths.map((m) => (
              <button key={m} type="button" onClick={() => selectMonth(m)} style={{
                width: "100%", textAlign: "left", padding: "12px 16px",
                fontSize: 13, fontWeight: selectedMonth === m ? 700 : 400,
                color: selectedMonth === m ? "var(--accent)" : "var(--text2)",
                backgroundColor: selectedMonth === m ? "var(--surface)" : "transparent",
                border: "none", borderBottom: "1px solid var(--border)", cursor: "pointer",
              }}>{fmtMonth(m)}</button>
            ))}
          </div>
          <div style={{ flex: 1, overflowY: "auto" }}>
            {!selectedMonth ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", padding: 32 }}>
                <p style={{ fontSize: 13, color: "var(--muted)" }}>Pilih bulan di kiri untuk melihat transaksi.</p>
              </div>
            ) : loadingTxs ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", padding: 32 }}>
                <p style={{ fontSize: 13, color: "var(--muted)" }}>Memuat...</p>
              </div>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, padding: "16px 16px 12px", borderBottom: "1px solid var(--border)" }}>
                  {[
                    { label: "Pemasukan", value: toRupiah(income), color: "var(--income)" },
                    { label: "Pengeluaran", value: toRupiah(expense), color: "var(--expense)" },
                    { label: "Saldo", value: toRupiah(income - expense), color: "var(--text)" },
                  ].map(({ label, value, color }) => (
                    <div key={label} style={{ backgroundColor: "var(--surface)", borderRadius: 10, padding: "10px 12px" }}>
                      <p style={{ fontSize: 10, color: "var(--muted)", marginBottom: 3 }}>{label}</p>
                      <p style={{ fontSize: 13, fontWeight: 700, color }}>{value}</p>
                    </div>
                  ))}
                </div>
                {archivedTxs.length === 0 ? (
                  <div style={{ padding: 32, textAlign: "center" }}>
                    <p style={{ fontSize: 13, color: "var(--muted)" }}>Tidak ada transaksi.</p>
                  </div>
                ) : archivedTxs.map((tx) => (
                  <div key={tx.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", borderBottom: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0, width: 60 }}>
                      <CalendarDays style={{ width: 11, height: 11, color: "var(--muted)" }} />
                      <span style={{ fontSize: 11, color: "var(--text2)" }}>{fmtDate(tx.date)}</span>
                    </div>
                    <CategoryBadge cat={tx.category} />
                    <span style={{ flex: 1, fontSize: 12, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tx.note || tx.category}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, flexShrink: 0, color: tx.type === "income" ? "var(--income)" : "var(--expense)" }}>
                      {tx.type === "income" ? "+" : "−"} {toRupiah(tx.amount)}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

