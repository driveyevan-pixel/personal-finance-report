"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  Archive,
  Calendar,
  CalendarDays,
  ChevronDown,
  Folder,
  List,
  Moon,
  MoreHorizontal,
  Pencil,
  PenLine,
  Plus,
  Search,
  Send,
  Sun,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { AiAssistantCard } from "./AiAssistantCard";
import { useTheme } from "./ThemeProvider";
import { useIsMobile } from "../hooks/useIsMobile";
import MobileDashboard from "./MobileDashboard";
import {
  ArchiveModal,
  CATEGORIES,
  CategoryBadge,
  DailyExpenseChart,
  ExpensesCategoryCard,
  fmtMonth,
  localToday,
  type MonthOption,
  MonthSelect,
  monthsList,
  SummaryCard,
  trendBadge,
} from "./shared";
import {
  fmtDate,
  monthKey,
  toRupiah,
  useMonthlySummary,
  type Transaction,
  type TxType,
} from "../hooks/useMonthlySummary";
import { useTransactions, type TransactionInput } from "../hooks/useTransactions";

const noopSubscribe = () => () => {};

function getTodayLabel(): string {
  return new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Root
// ─────────────────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const { theme, toggleTheme } = useTheme();
  const isMobile = useIsMobile();
  const txStore = useTransactions();
  const {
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
  } = txStore;

  const clientToday = useSyncExternalStore(noopSubscribe, localToday, () => "");
  const todayLabel = useSyncExternalStore(noopSubscribe, getTodayLabel, () => "");
  const months = useMemo<MonthOption[]>(
    () => (clientToday ? monthsList() : []),
    [clientToday],
  );

  const [txType, setTxType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [dateOverride, setDateOverride] = useState<string | null>(null);
  const [periodOverride, setPeriodOverride] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showArchive, setShowArchive] = useState(false);

  const date = dateOverride ?? clientToday;
  const period = periodOverride ?? (clientToday ? monthKey(clientToday) : "");
  const summary = useMonthlySummary(transactions, period);

  const resetForm = () => {
    setEditingId(null);
    setTxType("expense");
    setAmount("");
    setCategory("");
    setNote("");
    setDateOverride(null);
    setFormError("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount.replace(/[^\d]/g, ""));
    if (!Number.isSafeInteger(value) || value <= 0) {
      setFormError("Masukkan jumlah yang valid.");
      return;
    }
    if (!category) {
      setFormError("Pilih kategori.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFormError("Pilih tanggal yang valid.");
      return;
    }
    const input: TransactionInput = { type: txType, amount: value, category, note: note.trim(), date };
    if (editingId) {
      void updateTransaction(editingId, input);
    } else {
      void addTransaction(input);
    }
    resetForm();
    setShowModal(false);
  };

  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    setTxType(tx.type);
    setAmount(String(tx.amount));
    setCategory(tx.category);
    setNote(tx.note);
    setDateOverride(tx.date);
    setFormError("");
    setShowModal(true);
  };

  const remove = (id: string) => {
    if (!confirm("Hapus transaksi ini?")) return;
    void removeTransaction(id);
    if (editingId === id) {
      resetForm();
      setShowModal(false);
    }
  };

  const changeType = (t: TxType) => {
    setTxType(t);
    setCategory("");
  };

  if (!clientToday) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "var(--bg)" }}>
        <div
          style={{
            height: 64,
            borderBottom: "1px solid var(--border)",
            backgroundColor: "var(--card)",
            display: "flex",
            alignItems: "center",
            padding: "0 28px",
            gap: 12,
          }}
        >
          <div style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: "var(--surface)" }} />
          <div style={{ width: 110, height: 14, borderRadius: 6, backgroundColor: "var(--surface)" }} />
        </div>
      </div>
    );
  }

  if (isMobile) {
    return <MobileDashboard txStore={txStore} />;
  }

  return (
    <div style={{ backgroundColor: "var(--bg)", color: "var(--text)", minHeight: "100vh" }}>
      <TopBar
        todayLabel={todayLabel}
        theme={theme}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onToggleTheme={toggleTheme}
        onAddTx={() => {
          resetForm();
          setShowModal(true);
        }}
      />

      {error && (
        <div style={{ maxWidth: 1440, margin: "0 auto", padding: "12px 28px 0" }}>
          <div
            role="alert"
            style={{
              backgroundColor: "var(--expense-bg)",
              border: "1px solid var(--expense)",
              borderRadius: 12,
              padding: "10px 14px",
              fontSize: 13,
              color: "var(--expense)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <AlertTriangle style={{ width: 15, height: 15, flexShrink: 0 }} />
              {error}
            </span>
            <button
              type="button"
              aria-label="Tutup pesan error"
              onClick={clearError}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--expense)",
                cursor: "pointer",
                display: "flex",
                padding: 2,
              }}
            >
              <X style={{ width: 14, height: 14 }} />
            </button>
          </div>
        </div>
      )}

      <main
        style={{
          maxWidth: 1440,
          margin: "0 auto",
          padding: "20px 28px 52px",
          opacity: loading ? 0.6 : 1,
          transition: "opacity 0.3s",
        }}
      >
        {/* Row 1 — 3 Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mb-4">
          <SummaryCard
            label="Pemasukan"
            value={toRupiah(summary.income)}
            trend={trendBadge(summary.income, summary.prevIncome)}
            variant="income"
          />
          <SummaryCard
            label="Pengeluaran"
            value={toRupiah(summary.expense)}
            trend={trendBadge(summary.expense, summary.prevExpense)}
            variant="expense"
          />
          <SummaryCard
            label="Saldo"
            value={toRupiah(summary.balance)}
            variant="balance"
          />
        </div>

        {/* Row 2 — Chart (left wider) + Quick Form (right) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-3.5 mb-4 items-start">
          <DailyExpenseChart transactions={transactions} theme={theme} />
          <QuickForm
            txType={txType}
            setTxType={changeType}
            amount={amount}
            setAmount={setAmount}
            category={category}
            setCategory={setCategory}
            note={note}
            setNote={setNote}
            date={date}
            setDate={setDateOverride}
            error={formError}
            submit={submit}
            editingId={editingId}
            onCancel={resetForm}
          />
        </div>

        {/* Row 3 — Category + AI + History */}
        <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr_1.15fr] gap-3.5 items-start">
          <ExpensesCategoryCard
            byCategory={summary.byCategory}
            totalExpense={summary.totalExpense}
            period={period}
            months={months}
            onPeriodChange={setPeriodOverride}
          />
          <AiAssistantCard
            income={summary.income}
            expense={summary.expense}
            balance={summary.balance}
            byCategory={summary.byCategory}
            transactions={transactions}
            period={period}
          />
          <HistoryCard
            allTransactions={transactions}
            period={period}
            months={months}
            searchQuery={searchQuery}
            onPeriodChange={setPeriodOverride}
            onEdit={startEdit}
            onRemove={remove}
            onArchive={(month) => {
              if (confirm(`Arsipkan semua transaksi ${fmtMonth(month)}? Bulan ini akan direset ke 0.`)) {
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
          txType={txType}
          setTxType={changeType}
          amount={amount}
          setAmount={setAmount}
          category={category}
          setCategory={setCategory}
          note={note}
          setNote={setNote}
          date={date}
          setDate={setDateOverride}
          error={formError}
          submit={submit}
          editingId={editingId}
          onCancel={() => {
            resetForm();
            setShowModal(false);
          }}
        />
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

// ─────────────────────────────────────────────────────────────────────────────
// TopBar
// ─────────────────────────────────────────────────────────────────────────────

function TopBar({
  todayLabel,
  theme,
  searchQuery,
  onSearchChange,
  onToggleTheme,
  onAddTx,
}: {
  todayLabel: string;
  theme: "light" | "dark";
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onToggleTheme: () => void;
  onAddTx: () => void;
}) {
  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 40,
        borderBottom: "1px solid var(--border)",
        backgroundColor: theme === "dark" ? "rgba(18, 14, 11, 0.92)" : "rgba(250, 246, 240, 0.92)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
      }}
    >
      <div
        style={{
          maxWidth: 1440,
          margin: "0 auto",
          padding: "0 28px",
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        {/* Left: Logo + Title + Date */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: "var(--accent)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 17,
              fontWeight: 800,
              flexShrink: 0,
              boxShadow: "0 2px 8px rgba(217, 107, 39, 0.35)",
            }}
          >
            K
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", lineHeight: 1.2, letterSpacing: "-0.2px" }}>
              KeuanganKu
            </div>
            {todayLabel && (
              <div style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.2 }}>
                {todayLabel}
              </div>
            )}
          </div>
        </div>

        {/* Right: Search + Add + Theme toggle */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 99,
              padding: "7px 14px",
              width: 220,
            }}
          >
            <Search style={{ width: 13, height: 13, color: "var(--muted)", flexShrink: 0 }} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari transaksi..."
              aria-label="Cari transaksi"
              style={{
                flex: 1,
                minWidth: 0,
                border: "none",
                outline: "none",
                background: "transparent",
                fontSize: 12,
                color: "var(--text)",
              }}
            />
          </div>

          <button
            type="button"
            onClick={onAddTx}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              borderRadius: 99,
              padding: "9px 18px",
              backgroundColor: "var(--accent)",
              color: "#fff",
              fontSize: 13,
              fontWeight: 600,
              border: "none",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(217, 107, 39, 0.35)",
              whiteSpace: "nowrap",
            }}
          >
            <Plus style={{ width: 15, height: 15 }} />
            Tambah Transaksi
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
            style={{
              width: 38,
              height: 38,
              borderRadius: 99,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--text2)",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            {theme === "dark" ? <Sun style={{ width: 16, height: 16 }} /> : <Moon style={{ width: 16, height: 16 }} />}
          </button>
        </div>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// QuickForm
// ─────────────────────────────────────────────────────────────────────────────

function QuickForm({
  txType,
  setTxType,
  amount,
  setAmount,
  category,
  setCategory,
  note,
  setNote,
  date,
  setDate,
  error,
  submit,
  editingId,
  onCancel,
}: {
  txType: TxType;
  setTxType: (t: TxType) => void;
  amount: string;
  setAmount: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  note: string;
  setNote: (v: string) => void;
  date: string;
  setDate: (v: string) => void;
  error: string;
  submit: (e: React.FormEvent) => void;
  editingId: string | null;
  onCancel: () => void;
}) {
  const inp: React.CSSProperties = {
    width: "100%",
    outline: "none",
    backgroundColor: "var(--surface)",
    border: "1px solid var(--border)",
    color: "var(--text)",
    borderRadius: 12,
  };

  return (
    <div
      style={{
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: 16,
        padding: "18px 20px",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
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
          <Zap style={{ width: 14, height: 14, color: "var(--accent)" }} />
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>
          {editingId ? "Ubah Transaksi" : "Transaksi Cepat"}
        </span>
      </div>

      <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {/* Type toggle */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, backgroundColor: "var(--surface)", borderRadius: 12, padding: 4 }}>
          {(["income", "expense"] as TxType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTxType(t)}
              style={{
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 12,
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                ...(txType === t
                  ? {
                      backgroundColor: "var(--card)",
                      color: t === "income" ? "var(--income)" : "var(--expense)",
                      boxShadow: "var(--shadow-sm)",
                    }
                  : { backgroundColor: "transparent", color: "var(--muted)" }),
              }}
            >
              {t === "income" ? "Pemasukan" : "Pengeluaran"}
            </button>
          ))}
        </div>

        {/* Amount */}
        <div style={{ ...inp, padding: "10px 14px", display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 13, color: "var(--muted)", fontWeight: 600, flexShrink: 0 }}>Rp</span>
          <input
            aria-label="Nominal transaksi"
            type="text"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
            placeholder="0"
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              fontSize: 14,
              fontWeight: 600,
              color: "var(--text)",
              fontVariantNumeric: "tabular-nums",
            }}
          />
        </div>

        {/* Category */}
        <div style={{ position: "relative" }}>
          <Folder
            style={{
              width: 14,
              height: 14,
              color: "var(--muted)",
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
              pointerEvents: "none",
            }}
          />
          <select
            aria-label="Kategori transaksi"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            style={{ ...inp, padding: "10px 32px 10px 34px", fontSize: 12, appearance: "none", WebkitAppearance: "none" }}
          >
            <option value="">Pilih Kategori</option>
            {CATEGORIES[txType].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <ChevronDown
            style={{
              width: 14,
              height: 14,
              color: "var(--muted)",
              position: "absolute",
              right: 10,
              top: "50%",
              transform: "translateY(-50%)",
              pointerEvents: "none",
            }}
          />
        </div>

        {/* Note */}
        <div style={{ position: "relative" }}>
          <PenLine
            style={{
              width: 14,
              height: 14,
              color: "var(--muted)",
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
              pointerEvents: "none",
            }}
          />
          <input
            aria-label="Catatan transaksi"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan (opsional)..."
            style={{ ...inp, padding: "10px 14px 10px 34px", fontSize: 12 }}
          />
        </div>

        {/* Date */}
        <div style={{ position: "relative" }}>
          <Calendar
            style={{
              width: 14,
              height: 14,
              color: "var(--muted)",
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
              pointerEvents: "none",
            }}
          />
          <input
            aria-label="Tanggal transaksi"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ ...inp, padding: "10px 14px 10px 34px", fontSize: 12 }}
          />
        </div>

        {error && (
          <p role="alert" style={{ fontSize: 11, color: "var(--expense)", margin: 0 }}>
            {error}
          </p>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
          <button
            type="submit"
            style={{
              flex: 1,
              borderRadius: 12,
              padding: "11px 14px",
              backgroundColor: "var(--accent)",
              color: "#fff",
              fontSize: 13,
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              boxShadow: "0 2px 8px rgba(217, 107, 39, 0.35)",
            }}
          >
            <Send style={{ width: 13, height: 13 }} />
            {editingId ? "Simpan" : "Simpan Transaksi"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={onCancel}
              style={{
                borderRadius: 12,
                padding: "11px 14px",
                backgroundColor: "var(--surface)",
                color: "var(--text2)",
                fontSize: 13,
                border: "1px solid var(--border)",
                cursor: "pointer",
              }}
            >
              Batal
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HistoryCard
// ─────────────────────────────────────────────────────────────────────────────

function HistoryCard({
  allTransactions,
  period,
  months,
  searchQuery,
  onPeriodChange,
  onEdit,
  onRemove,
  onArchive,
  onShowArchive,
  archivedMonths,
}: {
  allTransactions: Transaction[];
  period: string;
  months: MonthOption[];
  searchQuery: string;
  onPeriodChange: (v: string) => void;
  onEdit: (tx: Transaction) => void;
  onRemove: (id: string) => void;
  onArchive: (month: string) => void;
  onShowArchive: () => void;
  archivedMonths: string[];
}) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const query = searchQuery.trim().toLowerCase();
  const rows = allTransactions
    .filter((t) => monthKey(t.date) === period)
    .filter((t) => {
      if (!query) return true;
      return (
        t.category.toLowerCase().includes(query) ||
        t.note.toLowerCase().includes(query) ||
        String(t.amount).includes(query)
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));

  return (
    <div
      style={{
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: 16,
        boxShadow: "var(--shadow-sm)",
        display: "flex",
        flexDirection: "column",
        minHeight: 280,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px 18px 12px",
          borderBottom: "1px solid var(--border)",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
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
            }}
          >
            <List style={{ width: 14, height: 14, color: "var(--accent)" }} />
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>
            Riwayat Transaksi
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <MonthSelect value={period} months={months} onChange={onPeriodChange} />
          {archivedMonths.length > 0 && (
            <button
              type="button"
              onClick={onShowArchive}
              style={{
                fontSize: 11,
                padding: "5px 10px",
                borderRadius: 8,
                backgroundColor: "var(--surface)",
                border: "1px solid var(--border)",
                color: "var(--text2)",
                cursor: "pointer",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Archive style={{ width: 12, height: 12 }} />
              Arsip
            </button>
          )}
          <button
            type="button"
            onClick={() => onArchive(period)}
            style={{
              fontSize: 11,
              padding: "5px 10px",
              borderRadius: 8,
              backgroundColor: "var(--expense)",
              border: "none",
              color: "#fff",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Reset Bulan
          </button>
        </div>
      </div>

      {/* Rows */}
      <div style={{ flex: 1, overflowY: "auto", maxHeight: 340 }}>
        {rows.length === 0 ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "48px 24px" }}>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>
              {query ? "Transaksi tidak ditemukan." : "Belum ada transaksi bulan ini."}
            </p>
          </div>
        ) : (
          rows.map((tx) => (
            <div
              key={tx.id}
              className="hover:bg-[var(--surface)] transition-colors"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 18px",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0, width: 58 }}>
                <CalendarDays style={{ width: 11, height: 11, color: "var(--muted)" }} />
                <span style={{ fontSize: 11, color: "var(--text2)", whiteSpace: "nowrap" }}>
                  {fmtDate(tx.date)}
                </span>
              </div>
              <div style={{ flexShrink: 0 }}>
                <CategoryBadge cat={tx.category} />
              </div>
              <span
                style={{
                  flex: 1,
                  fontSize: 12,
                  color: "var(--text)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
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
              <div style={{ position: "relative", flexShrink: 0 }} ref={openMenu === tx.id ? menuRef : undefined}>
                <button
                  type="button"
                  aria-label="Aksi transaksi"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === tx.id}
                  onClick={() => setOpenMenu(openMenu === tx.id ? null : tx.id)}
                  style={{
                    padding: "4px 6px",
                    borderRadius: 6,
                    backgroundColor: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--muted)",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <MoreHorizontal style={{ width: 14, height: 14 }} />
                </button>
                {openMenu === tx.id && (
                  <div
                    role="menu"
                    style={{
                      position: "absolute",
                      right: 0,
                      top: 26,
                      zIndex: 20,
                      borderRadius: 10,
                      padding: "4px 0",
                      boxShadow: "var(--shadow-lg)",
                      minWidth: 110,
                      backgroundColor: "var(--card2)",
                      border: "1px solid var(--border2)",
                    }}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className="hover:bg-[var(--surface)]"
                      onClick={() => {
                        onEdit(tx);
                        setOpenMenu(null);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 7,
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: 12,
                        color: "var(--text)",
                        backgroundColor: "transparent",
                        border: "none",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <Pencil style={{ width: 12, height: 12 }} />
                      Edit
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="hover:bg-[var(--surface)]"
                      onClick={() => {
                        onRemove(tx.id);
                        setOpenMenu(null);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 7,
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: 12,
                        color: "var(--expense)",
                        backgroundColor: "transparent",
                        border: "none",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <Trash2 style={{ width: 12, height: 12 }} />
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TxModal
// ─────────────────────────────────────────────────────────────────────────────

function TxModal({
  txType,
  setTxType,
  amount,
  setAmount,
  category,
  setCategory,
  note,
  setNote,
  date,
  setDate,
  error,
  submit,
  editingId,
  onCancel,
}: {
  txType: TxType;
  setTxType: (t: TxType) => void;
  amount: string;
  setAmount: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  note: string;
  setNote: (v: string) => void;
  date: string;
  setDate: (v: string) => void;
  error: string;
  submit: (e: React.FormEvent) => void;
  editingId: string | null;
  onCancel: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  const fi: React.CSSProperties = {
    width: "100%",
    borderRadius: 10,
    padding: "11px 14px",
    fontSize: 13,
    outline: "none",
    backgroundColor: "var(--surface)",
    border: "1px solid var(--border)",
    color: "var(--text)",
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        backgroundColor: "rgba(0, 0, 0, 0.6)",
        backdropFilter: "blur(6px)",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingId ? "Ubah Transaksi" : "Tambah Transaksi"}
        style={{
          width: "100%",
          maxWidth: 420,
          borderRadius: 20,
          padding: 26,
          backgroundColor: "var(--card)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-lg)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", margin: 0 }}>
            {editingId ? "Ubah Transaksi" : "Tambah Transaksi"}
          </h2>
          <button
            type="button"
            aria-label="Tutup modal transaksi"
            onClick={onCancel}
            style={{
              width: 30,
              height: 30,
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
            <X style={{ width: 15, height: 15 }} />
          </button>
        </div>

        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, backgroundColor: "var(--surface)", borderRadius: 12, padding: 4 }}>
            {(["income", "expense"] as TxType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTxType(t)}
                style={{
                  borderRadius: 8,
                  padding: "9px 12px",
                  fontSize: 12,
                  fontWeight: 600,
                  border: "none",
                  cursor: "pointer",
                  ...(txType === t
                    ? {
                        backgroundColor: "var(--card)",
                        color: t === "income" ? "var(--income)" : "var(--expense)",
                        boxShadow: "var(--shadow-sm)",
                      }
                    : { backgroundColor: "transparent", color: "var(--muted)" }),
                }}
              >
                {t === "income" ? "Pemasukan" : "Pengeluaran"}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="modal-amount" style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--muted)", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Jumlah (IDR)
            </label>
            <input
              id="modal-amount"
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="0"
              style={fi}
            />
          </div>

          <div>
            <label htmlFor="modal-category" style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--muted)", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Kategori
            </label>
            <select
              id="modal-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={fi}
            >
              <option value="">Pilih kategori</option>
              {CATEGORIES[txType].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="modal-note" style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--muted)", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Catatan
            </label>
            <input
              id="modal-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Opsional"
              style={fi}
            />
          </div>

          <div>
            <label htmlFor="modal-date" style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--muted)", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Tanggal
            </label>
            <input
              id="modal-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={fi}
            />
          </div>

          {error && (
            <p role="alert" style={{ fontSize: 11, color: "var(--expense)", margin: 0 }}>
              {error}
            </p>
          )}

          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <button
              type="submit"
              style={{
                flex: 1,
                borderRadius: 12,
                padding: "12px 20px",
                backgroundColor: "var(--accent)",
                color: "#fff",
                fontSize: 13,
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(217, 107, 39, 0.35)",
              }}
            >
              {editingId ? "Simpan Perubahan" : "Tambah Transaksi"}
            </button>
            <button
              type="button"
              onClick={onCancel}
              style={{
                borderRadius: 12,
                padding: "12px 20px",
                backgroundColor: "var(--surface)",
                color: "var(--text2)",
                fontSize: 13,
                border: "1px solid var(--border)",
                cursor: "pointer",
              }}
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
