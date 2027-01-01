"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  Archive,
  Bell,
  Briefcase,
  Calendar,
  Car,
  CircleDot,
  Download,
  Film,
  Gift,
  HeartPulse,
  Landmark,
  Moon,
  MoreHorizontal,
  Pencil,
  PenLine,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Star,
  Sun,
  Tag,
  Trash2,
  TrendingUp,
  User,
  Utensils,
  Wallet,
  X,
} from "lucide-react";
import { AiAssistantCard } from "./AiAssistantCard";
import { useTheme } from "./ThemeProvider";
import { useIsMobile } from "../hooks/useIsMobile";
import MobileDashboard from "./MobileDashboard";
import {
  ArchiveModal,
  CAT_COLORS,
  CATEGORIES,
  CategoryBadge,
  DailyExpenseChart,
  fmtMonth,
  localToday,
  type MonthOption,
  MonthSelect,
  monthsList,
  toShort,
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
const BUDGET_STORAGE_KEY = "keuanganku_monthly_budget";
const ACCOUNTS_STORAGE_KEY = "keuanganku_tx_accounts";
const ACCOUNT_OPTIONS = ["Bank Jago (Utama)", "Tunai", "QRIS Jago", "Transfer Bank"];

const QUICK_AMOUNTS = [
  { label: "+10rb", value: 10_000 },
  { label: "+20rb", value: 20_000 },
  { label: "+50rb", value: 50_000 },
  { label: "+100rb", value: 100_000 },
];

const CAT_WEIGHTS: Record<string, number> = {
  Makanan: 0.32,
  Transport: 0.18,
  Belanja: 0.16,
  Hiburan: 0.12,
  Kesehatan: 0.12,
  Lainnya: 0.10,
};

function getTodayLabel(): string {
  return new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function readStoredBudget(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem(BUDGET_STORAGE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function readStoredAccounts(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function getDaysRemaining(todayIso: string): number {
  if (!todayIso) return 0;
  const [y, m, d] = todayIso.split("-").map(Number);
  return Math.max(0, new Date(y, m, 0).getDate() - d);
}

function CatIcon({ name, size = 16, color }: { name: string; size?: number; color?: string }) {
  const style = { width: size, height: size, color: color ?? CAT_COLORS[name] ?? "var(--accent)" };
  switch (name) {
    case "Makanan":   return <Utensils style={style} />;
    case "Transport": return <Car style={style} />;
    case "Belanja":   return <ShoppingBag style={style} />;
    case "Hiburan":   return <Film style={style} />;
    case "Kesehatan": return <HeartPulse style={style} />;
    case "Gaji":      return <Wallet style={style} />;
    case "Bonus":     return <Star style={style} />;
    case "Investasi": return <TrendingUp style={style} />;
    case "Allowance": return <Tag style={style} />;
    case "Business":  return <Briefcase style={style} />;
    case "Gift":      return <Gift style={style} />;
    default:          return <CircleDot style={style} />;
  }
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
  const [account, setAccount] = useState(ACCOUNT_OPTIONS[0]);
  const [accountMap, setAccountMap] = useState<Record<string, string>>(() => readStoredAccounts());
  const [dateOverride, setDateOverride] = useState<string | null>(null);
  const [periodOverride, setPeriodOverride] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [customBudget, setCustomBudget] = useState<number>(() => readStoredBudget());

  const date = dateOverride ?? clientToday;
  const period = periodOverride ?? (clientToday ? monthKey(clientToday) : "");
  const summary = useMonthlySummary(transactions, period);

  const effectiveBudget = customBudget > 0 ? customBudget : summary.income;
  const remainingBudget = effectiveBudget > 0 ? effectiveBudget - summary.expense : summary.balance;
  const usedPct = effectiveBudget > 0 ? Math.min(100, Math.round((summary.expense / effectiveBudget) * 100)) : 0;
  const daysLeft = getDaysRemaining(clientToday);
  const savingRate = summary.income > 0 ? Math.round((summary.balance / summary.income) * 100) : 0;

  const updateBudget = (next: number) => {
    setCustomBudget(next);
    try {
      if (next > 0) localStorage.setItem(BUDGET_STORAGE_KEY, String(next));
      else localStorage.removeItem(BUDGET_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleEditBudget = () => {
    const raw = prompt(
      "Masukkan target anggaran bulanan (Rp), atau kosongkan untuk mengikuti total pemasukan:",
      customBudget > 0 ? String(customBudget) : "",
    );
    if (raw === null) return;
    const cleaned = Number(raw.replace(/[^\d]/g, ""));
    updateBudget(Number.isFinite(cleaned) && cleaned > 0 ? cleaned : 0);
  };

  const saveTxAccount = (txId: string, acc: string) => {
    const next = { ...accountMap, [txId]: acc };
    setAccountMap(next);
    try {
      localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTxType("expense");
    setAmount("");
    setCategory("");
    setNote("");
    setAccount(ACCOUNT_OPTIONS[0]);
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
      setFormError("Pilih kategori terlebih dahulu.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFormError("Pilih tanggal yang valid.");
      return;
    }
    const input: TransactionInput = { type: txType, amount: value, category, note: note.trim(), date };
    if (editingId) {
      saveTxAccount(editingId, account);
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
    setAccount(accountMap[tx.id] ?? ACCOUNT_OPTIONS[0]);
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
            padding: "0 32px",
            gap: 12,
          }}
        >
          <div style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: "var(--surface)" }} />
          <div style={{ width: 120, height: 14, borderRadius: 6, backgroundColor: "var(--surface)" }} />
        </div>
      </div>
    );
  }

  if (isMobile) {
    return <MobileDashboard txStore={txStore} />;
  }

  const incomeTrend = trendBadge(summary.income, summary.prevIncome);

  return (
    <div style={{ backgroundColor: "var(--bg)", color: "var(--text)", minHeight: "100vh" }}>
      <TopBar
        theme={theme}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onToggleTheme={toggleTheme}
        onShowArchive={() => setShowArchive(true)}
        hasArchives={archivedMonths.length > 0}
        onAddTx={() => {
          resetForm();
          setShowModal(true);
        }}
      />

      {error && (
        <div style={{ maxWidth: 1536, margin: "0 auto", padding: "14px 32px 0" }}>
          <div
            role="alert"
            style={{
              backgroundColor: "var(--expense-bg)",
              border: "1px solid var(--expense)",
              borderRadius: 12,
              padding: "10px 16px",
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
              style={{ background: "transparent", border: "none", color: "var(--expense)", cursor: "pointer", display: "flex", padding: 2 }}
            >
              <X style={{ width: 14, height: 14 }} />
            </button>
          </div>
        </div>
      )}

      <main
        className="max-w-[1536px] mx-auto px-6 lg:px-8 py-6"
        style={{ opacity: loading ? 0.6 : 1, transition: "opacity 0.3s" }}
      >
        {/* Sub-header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-center gap-3">
            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{todayLabel}</span>
            <MonthSelect value={period} months={months} onChange={setPeriodOverride} />
            {archivedMonths.length > 0 && (
              <button
                type="button"
                onClick={() => setShowArchive(true)}
                style={{
                  fontSize: 12,
                  padding: "5px 11px",
                  borderRadius: 10,
                  backgroundColor: "var(--card)",
                  border: "1px solid var(--border)",
                  color: "var(--text2)",
                  cursor: "pointer",
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <Archive style={{ width: 13, height: 13 }} />
                Arsip
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (confirm(`Arsipkan semua transaksi ${fmtMonth(period)}? Bulan ini akan direset ke 0.`)) {
                  void archiveMonth(period);
                }
              }}
              style={{
                fontSize: 12,
                padding: "5px 11px",
                borderRadius: 10,
                backgroundColor: "var(--expense-bg)",
                border: "1px solid transparent",
                color: "var(--expense)",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Reset Bulan
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              borderRadius: 10,
              padding: "7px 14px",
              backgroundColor: "var(--card)",
              border: "1px solid var(--border2)",
              color: "var(--accent)",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <Plus style={{ width: 14, height: 14 }} />
            Catat Transaksi
          </button>
        </div>

        {/* Focus Split-Screen 12-Col Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* KOLOM KIRI (7 cols): Dashboard & Insight Data */}
          <div className="md:col-span-7 flex flex-col gap-5">
            {/* KARTU 1: Sisa Anggaran Bulan Ini */}
            <section
              style={{
                backgroundColor: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: 18,
                padding: "20px 22px",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
                {/* Left: Main Budget / Balance */}
                <div className="xl:col-span-5">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>
                      {effectiveBudget > 0 ? "Sisa Anggaran Bulan Ini" : "Saldo Bulan Ini"}
                    </span>
                    <button
                      type="button"
                      onClick={handleEditBudget}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 11,
                        fontWeight: 600,
                        color: "var(--accent)",
                        backgroundColor: "var(--accent-dim)",
                        border: "none",
                        borderRadius: 99,
                        padding: "3px 9px",
                        cursor: "pointer",
                      }}
                    >
                      <Pencil style={{ width: 10, height: 10 }} />
                      Atur
                    </button>
                  </div>
                  <p
                    style={{
                      fontSize: 28,
                      fontWeight: 800,
                      color: remainingBudget < 0 ? "var(--expense)" : "var(--text)",
                      fontVariantNumeric: "tabular-nums",
                      lineHeight: 1.15,
                      margin: "0 0 4px",
                    }}
                  >
                    {toRupiah(remainingBudget)}
                  </p>
                  <p style={{ fontSize: 11, color: "var(--muted)", margin: "0 0 12px" }}>
                    {effectiveBudget > 0
                      ? `tersisa dari total anggaran ${toRupiah(effectiveBudget)}`
                      : "Ketuk Atur untuk menetapkan target anggaran bulanan"}
                  </p>

                  {/* Slim progress bar */}
                  <div style={{ height: 7, borderRadius: 99, backgroundColor: "var(--surface2)", overflow: "hidden", marginBottom: 8 }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${usedPct}%`,
                        borderRadius: 99,
                        backgroundColor: usedPct >= 90 ? "var(--expense)" : "var(--accent)",
                        transition: "width 0.3s ease",
                      }}
                    />
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>
                    <strong style={{ color: "var(--text2)" }}>{usedPct}% Terpakai</strong> &bull; Sisa {daysLeft} hari lagi &bull; Status:{" "}
                    <span style={{ color: usedPct >= 90 ? "var(--expense)" : "var(--income)", fontWeight: 600 }}>
                      {usedPct >= 90 ? "Waspada" : "Aman & Sesuai Target"}
                    </span>
                  </div>
                </div>

                {/* Right: 3 Sub-Metrics */}
                <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Pemasukan */}
                  <div
                    style={{
                      backgroundColor: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: 14,
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 500, marginBottom: 4 }}>
                      Pemasukan
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", fontVariantNumeric: "tabular-nums", marginBottom: 6 }}>
                      {toRupiah(summary.income)}
                    </div>
                    <span
                      style={{
                        display: "inline-block",
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: 99,
                        backgroundColor: incomeTrend ? (incomeTrend.isUp ? "var(--income-bg)" : "var(--expense-bg)") : "var(--income-bg)",
                        color: incomeTrend ? (incomeTrend.isUp ? "var(--income)" : "var(--expense)") : "var(--income)",
                      }}
                    >
                      {incomeTrend ? `${incomeTrend.text} vs bln lalu` : "Bulan ini"}
                    </span>
                  </div>

                  {/* Pengeluaran */}
                  <div
                    style={{
                      backgroundColor: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: 14,
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 500, marginBottom: 4 }}>
                      Pengeluaran
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", fontVariantNumeric: "tabular-nums", marginBottom: 6 }}>
                      {toRupiah(summary.expense)}
                    </div>
                    <span
                      style={{
                        display: "inline-block",
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: 99,
                        backgroundColor: "var(--accent-dim)",
                        color: "var(--accent)",
                      }}
                    >
                      {usedPct}% dari batas
                    </span>
                  </div>

                  {/* Tabungan Terkumpul */}
                  <div
                    style={{
                      backgroundColor: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: 14,
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 500, marginBottom: 4 }}>
                      Tabungan Terkumpul
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", fontVariantNumeric: "tabular-nums", marginBottom: 6 }}>
                      {toRupiah(summary.balance)}
                    </div>
                    <span
                      style={{
                        display: "inline-block",
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: 99,
                        backgroundColor: savingRate >= 20 ? "var(--income-bg)" : "var(--accent-dim)",
                        color: savingRate >= 20 ? "var(--income)" : "var(--accent)",
                      }}
                    >
                      {savingRate}% Savings Rate
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* KARTU 2: Tren Pengeluaran Harian */}
            <DailyExpenseChart transactions={transactions} theme={theme} />

            {/* KARTU 3: Evaluasi Anggaran Kategori (Budget Pacing) */}
            <BudgetPacingCard
              byCategory={summary.byCategory}
              totalBudget={effectiveBudget > 0 ? effectiveBudget : summary.expense}
            />

            {/* KARTU 4: Riwayat Transaksi Terbaru */}
            <HistoryTableCard
              allTransactions={transactions}
              period={period}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              catFilter={catFilter}
              onCatFilterChange={setCatFilter}
              accountMap={accountMap}
              onEdit={startEdit}
              onRemove={remove}
            />
          </div>

          {/* KOLOM KANAN (5 cols): Sticky Action & AI Panel */}
          <div className="md:col-span-5 flex flex-col gap-5 md:sticky md:top-20">
            {/* KARTU ATAS: Catat Transaksi Cepat */}
            <QuickForm
              txType={txType}
              setTxType={changeType}
              amount={amount}
              setAmount={setAmount}
              category={category}
              setCategory={setCategory}
              note={note}
              setNote={setNote}
              account={account}
              setAccount={setAccount}
              date={date}
              setDate={setDateOverride}
              error={formError}
              submit={submit}
              editingId={editingId}
              onCancel={resetForm}
              byCategory={summary.byCategory}
              totalBudget={effectiveBudget > 0 ? effectiveBudget : summary.expense}
            />

            {/* KARTU BAWAH: Wawasan KeuanganKu (AI) */}
            <AiAssistantCard
              income={summary.income}
              expense={summary.expense}
              balance={summary.balance}
              byCategory={summary.byCategory}
              transactions={transactions}
              period={period}
              budget={effectiveBudget}
            />
          </div>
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
  theme,
  searchQuery,
  onSearchChange,
  onToggleTheme,
  onShowArchive,
  hasArchives,
  onAddTx,
}: {
  theme: "light" | "dark";
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onToggleTheme: () => void;
  onShowArchive: () => void;
  hasArchives: boolean;
  onAddTx: () => void;
}) {
  return (
    <header
      className="hidden md:flex sticky top-0 z-40 h-16 items-center justify-between px-8 border-b"
      style={{
        borderColor: "var(--border)",
        backgroundColor: "var(--card)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      {/* Left: Logo + Brand */}
      <div className="flex items-center gap-3 shrink-0">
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
            boxShadow: "0 2px 8px rgba(217, 107, 39, 0.35)",
          }}
        >
          K
        </div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", lineHeight: 1.2 }}>
            KeuanganKu
          </div>
          <div style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.2 }}>
            Dasbor Anggaran Pribadi
          </div>
        </div>
      </div>

      {/* Right: Search + Actions + Profile */}
      <div className="flex items-center gap-3">
        <div
          className="w-72 flex items-center gap-2 rounded-full px-3.5 py-1.5"
          style={{
            backgroundColor: "var(--surface)",
            border: "1px solid var(--border)",
          }}
        >
          <Search style={{ width: 14, height: 14, color: "var(--muted)", flexShrink: 0 }} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari transaksi, kategori..."
            aria-label="Cari transaksi atau kategori"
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
          onClick={hasArchives ? onShowArchive : undefined}
          aria-label="Notifikasi dan arsip"
          style={{
            width: 34,
            height: 34,
            borderRadius: 99,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "var(--surface)",
            border: "1px solid var(--border)",
            color: "var(--text2)",
            cursor: hasArchives ? "pointer" : "default",
          }}
        >
          <Bell style={{ width: 15, height: 15 }} />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
          style={{
            width: 50,
            height: 28,
            borderRadius: 99,
            backgroundColor: "var(--surface2)",
            border: "1px solid var(--border)",
            padding: 3,
            display: "flex",
            alignItems: "center",
            justifyContent: theme === "dark" ? "flex-end" : "flex-start",
            cursor: "pointer",
          }}
        >
          <span
            style={{
              width: 20,
              height: 20,
              borderRadius: 99,
              backgroundColor: "var(--card)",
              boxShadow: "var(--shadow-sm)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--accent)",
            }}
          >
            {theme === "dark" ? <Moon style={{ width: 12, height: 12 }} /> : <Sun style={{ width: 12, height: 12 }} />}
          </span>
        </button>

        <div
          className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-full"
          style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)" }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 99,
              backgroundColor: "var(--accent-dim)",
              color: "var(--accent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <User style={{ width: 13, height: 13 }} />
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text)" }}>Justin</span>
        </div>

        <button
          type="button"
          onClick={onAddTx}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            borderRadius: 10,
            padding: "7px 14px",
            backgroundColor: "transparent",
            border: "1px solid var(--accent)",
            color: "var(--accent)",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          <Plus style={{ width: 14, height: 14 }} />
          Catat Transaksi
        </button>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BudgetPacingCard
// ─────────────────────────────────────────────────────────────────────────────

function BudgetPacingCard({
  byCategory,
  totalBudget,
}: {
  byCategory: [string, number][];
  totalBudget: number;
}) {
  const categoriesToShow = useMemo(() => {
    const map = new Map(byCategory);
    const defaults = ["Makanan", "Transport", "Belanja", "Hiburan"];
    const keys = [...new Set([...byCategory.map(([k]) => k), ...defaults])].slice(0, 4);
    return keys.map((name) => {
      const spent = map.get(name) ?? 0;
      const weight = CAT_WEIGHTS[name] ?? 0.15;
      const limit = totalBudget > 0 ? Math.round(totalBudget * weight) : 0;
      const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
      const remaining = Math.max(0, limit - spent);
      let statusLabel = "Aman";
      let statusColor = "var(--income)";
      if (limit > 0 && spent > limit) {
        statusLabel = "Melebihi";
        statusColor = "var(--expense)";
      } else if (pct <= 50 && spent > 0) {
        statusLabel = "Sangat Hemat";
        statusColor = "var(--accent)";
      } else if (pct <= 80) {
        statusLabel = limit > 0 ? `Tersisa ${toShort(remaining)}` : "Aman";
        statusColor = "var(--income)";
      } else {
        statusLabel = "Hampir Penuh";
        statusColor = "var(--expense)";
      }
      return { name, spent, limit, pct, statusLabel, statusColor };
    });
  }, [byCategory, totalBudget]);

  return (
    <section
      style={{
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: 16,
        padding: "18px 20px",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div className="flex items-center justify-between mb-3.5">
        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>
          Evaluasi Anggaran Kategori
        </span>
        <span style={{ fontSize: 11, color: "var(--muted)" }}>Budget Pacing</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {categoriesToShow.map(({ name, spent, limit, pct, statusLabel, statusColor }) => (
          <div
            key={name}
            style={{
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              padding: "11px 12px",
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text)" }}>{name}</span>
              <span style={{ fontSize: 10, fontWeight: 700, color: statusColor }}>{statusLabel}</span>
            </div>
            <div style={{ fontSize: 11, color: "var(--text2)", fontVariantNumeric: "tabular-nums", marginBottom: 7 }}>
              <strong style={{ color: "var(--text)" }}>{toRupiah(spent)}</strong>
              {limit > 0 ? ` / ${toRupiah(limit)}` : ""}
            </div>
            <div style={{ height: 5, borderRadius: 99, backgroundColor: "var(--surface2)", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${pct}%`,
                  borderRadius: 99,
                  backgroundColor: CAT_COLORS[name] ?? "var(--accent)",
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// QuickForm (Right Top Sticky Card)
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
  account,
  setAccount,
  date,
  setDate,
  error,
  submit,
  editingId,
  onCancel,
  byCategory,
  totalBudget,
}: {
  txType: TxType;
  setTxType: (t: TxType) => void;
  amount: string;
  setAmount: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  note: string;
  setNote: (v: string) => void;
  account: string;
  setAccount: (v: string) => void;
  date: string;
  setDate: (v: string) => void;
  error: string;
  submit: (e: React.FormEvent) => void;
  editingId: string | null;
  onCancel: () => void;
  byCategory: [string, number][];
  totalBudget: number;
}) {
  const numericAmount = Number(amount.replace(/[^\d]/g, "")) || 0;
  const activeCatSpent = category ? (byCategory.find(([c]) => c === category)?.[1] ?? 0) : 0;
  const activeCatLimit = category && totalBudget > 0 ? Math.round(totalBudget * (CAT_WEIGHTS[category] ?? 0.15)) : 0;
  const projectedRemaining = activeCatLimit - activeCatSpent - numericAmount;

  return (
    <section
      style={{
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: 16,
        padding: "18px 20px",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div className="flex items-center justify-between mb-3.5">
        <div className="flex items-center gap-2">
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
            <PenLine style={{ width: 14, height: 14, color: "var(--accent)" }} />
          </div>
          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>
            {editingId ? "Ubah Transaksi" : "Catat Transaksi Cepat"}
          </span>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={onCancel}
            style={{ fontSize: 11, color: "var(--muted)", background: "transparent", border: "none", cursor: "pointer" }}
          >
            Batal
          </button>
        )}
      </div>

      <form onSubmit={submit} className="flex flex-col gap-3">
        {/* Segmented pill toggle */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 4,
            backgroundColor: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: 4,
          }}
        >
          {(["expense", "income"] as TxType[]).map((t) => {
            const active = txType === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTxType(t)}
                style={{
                  borderRadius: 8,
                  padding: "8px 10px",
                  fontSize: 12,
                  fontWeight: 600,
                  border: "none",
                  cursor: "pointer",
                  backgroundColor: active ? "var(--accent)" : "transparent",
                  color: active ? "#fff" : "var(--text2)",
                }}
              >
                {t === "expense" ? "Pengeluaran (Keluar)" : "Pemasukan (Masuk)"}
              </button>
            );
          })}
        </div>

        {/* Big Amount + Quick Chips */}
        <div
          style={{
            backgroundColor: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: "10px 14px",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span style={{ fontSize: 16, fontWeight: 700, color: "var(--muted)" }}>Rp</span>
          <input
            aria-label="Nominal transaksi"
            type="text"
            inputMode="numeric"
            value={numericAmount > 0 ? numericAmount.toLocaleString("id-ID") : ""}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
            placeholder="0"
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              fontSize: 22,
              fontWeight: 800,
              color: "var(--text)",
              fontVariantNumeric: "tabular-nums",
            }}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_AMOUNTS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setAmount(String(numericAmount + item.value))}
              style={{
                borderRadius: 99,
                padding: "4px 10px",
                fontSize: 11,
                fontWeight: 600,
                backgroundColor: "var(--surface)",
                border: "1px solid var(--border)",
                color: "var(--text2)",
                cursor: "pointer",
              }}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setAmount("")}
            style={{
              borderRadius: 99,
              padding: "4px 10px",
              fontSize: 11,
              fontWeight: 600,
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--muted)",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 3,
            }}
          >
            <RotateCcw style={{ width: 10, height: 10 }} />
            Pas
          </button>
        </div>

        {/* Category Grid (6 buttons) */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", marginBottom: 6 }}>Kategori</div>
          <div className="grid grid-cols-3 gap-2">
            {CATEGORIES[txType].slice(0, 6).map((c) => {
              const active = category === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 10px",
                    borderRadius: 10,
                    backgroundColor: active ? "var(--accent-dim)" : "var(--surface)",
                    border: `1.5px solid ${active ? "var(--accent)" : "var(--border)"}`,
                    cursor: "pointer",
                    overflow: "hidden",
                  }}
                >
                  <CatIcon name={c} size={14} color={active ? "var(--accent)" : CAT_COLORS[c]} />
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: active ? "var(--accent)" : "var(--text2)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {c}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Note */}
        <div
          style={{
            backgroundColor: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 10,
            padding: "9px 12px",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <PenLine style={{ width: 13, height: 13, color: "var(--muted)", flexShrink: 0 }} />
          <input
            aria-label="Catatan transaksi"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan (contoh: Makan siang di warung)..."
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              fontSize: 12,
              color: "var(--text)",
            }}
          />
        </div>

        {/* Date & Account */}
        <div className="grid grid-cols-2 gap-2">
          <div
            style={{
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              padding: "8px 10px",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Calendar style={{ width: 13, height: 13, color: "var(--muted)", flexShrink: 0 }} />
            <input
              aria-label="Tanggal transaksi"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={{
                flex: 1,
                minWidth: 0,
                border: "none",
                outline: "none",
                background: "transparent",
                fontSize: 11,
                color: "var(--text)",
              }}
            />
          </div>

          <div
            style={{
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              padding: "8px 10px",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Landmark style={{ width: 13, height: 13, color: "var(--muted)", flexShrink: 0 }} />
            <select
              aria-label="Akun atau metode pembayaran"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              style={{
                flex: 1,
                minWidth: 0,
                border: "none",
                outline: "none",
                background: "transparent",
                fontSize: 11,
                color: "var(--text)",
              }}
            >
              {ACCOUNT_OPTIONS.map((acc) => (
                <option key={acc} value={acc}>{acc}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Mini Budget Alert */}
        {txType === "expense" && category && activeCatLimit > 0 && (
          <div
            style={{
              fontSize: 11,
              color: projectedRemaining < 0 ? "var(--expense)" : "var(--accent)",
              backgroundColor: projectedRemaining < 0 ? "var(--expense-bg)" : "var(--accent-dim)",
              borderRadius: 10,
              padding: "7px 10px",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <AlertTriangle style={{ width: 13, height: 13, flexShrink: 0 }} />
            <span>
              {projectedRemaining >= 0
                ? `Sisa budget ${category}: ${toRupiah(projectedRemaining)} tersisa setelah dicatat`
                : `Budget ${category} akan melebihi batas sebesar ${toRupiah(Math.abs(projectedRemaining))}`}
            </span>
          </div>
        )}

        {error && (
          <p role="alert" style={{ fontSize: 11, color: "var(--expense)", margin: 0 }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          className="hover:opacity-95 transition-opacity"
          style={{
            width: "100%",
            borderRadius: 12,
            padding: "12px 16px",
            backgroundColor: "var(--accent)",
            color: "#fff",
            fontSize: 13,
            fontWeight: 700,
            border: "none",
            cursor: "pointer",
            boxShadow: "0 4px 14px rgba(217, 107, 39, 0.32)",
          }}
        >
          {editingId ? "Simpan Perubahan" : "Simpan Transaksi"}
        </button>
      </form>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HistoryTableCard (Left Bottom Card with Search, Category Filter, Export CSV)
// ─────────────────────────────────────────────────────────────────────────────

function HistoryTableCard({
  allTransactions,
  period,
  searchQuery,
  onSearchChange,
  catFilter,
  onCatFilterChange,
  accountMap,
  onEdit,
  onRemove,
}: {
  allTransactions: Transaction[];
  period: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  catFilter: string;
  onCatFilterChange: (c: string) => void;
  accountMap: Record<string, string>;
  onEdit: (tx: Transaction) => void;
  onRemove: (id: string) => void;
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
    .filter((t) => (!catFilter ? true : t.category === catFilter))
    .filter((t) => {
      if (!query) return true;
      return (
        t.category.toLowerCase().includes(query) ||
        t.note.toLowerCase().includes(query) ||
        String(t.amount).includes(query)
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));

  const allCategories = [...new Set([...CATEGORIES.expense, ...CATEGORIES.income])];

  const handleExportCsv = () => {
    const header = ["Tanggal", "Tipe", "Kategori", "Catatan", "Akun", "Jumlah"];
    const lines = rows.map((t) => [
      t.date,
      t.type,
      t.category,
      `"${(t.note || "").replace(/"/g, '""')}"`,
      `"${(accountMap[t.id] ?? "Bank Jago").replace(/"/g, '""')}"`,
      String(t.amount),
    ]);
    const csv = [header.join(","), ...lines.map((l) => l.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keuanganku-${period || "transaksi"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      style={{
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: 16,
        boxShadow: "var(--shadow-sm)",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b"
        style={{ borderColor: "var(--border)" }}
      >
        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>
          Riwayat Transaksi Terbaru
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1"
            style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)" }}
          >
            <Search style={{ width: 12, height: 12, color: "var(--muted)" }} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search..."
              aria-label="Filter riwayat transaksi"
              style={{
                width: 110,
                border: "none",
                outline: "none",
                background: "transparent",
                fontSize: 11,
                color: "var(--text)",
              }}
            />
          </div>

          <select
            aria-label="Filter kategori"
            value={catFilter}
            onChange={(e) => onCatFilterChange(e.target.value)}
            style={{
              borderRadius: 8,
              padding: "5px 9px",
              fontSize: 11,
              outline: "none",
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--text2)",
              cursor: "pointer",
            }}
          >
            <option value="">Semua Kategori</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              borderRadius: 8,
              padding: "5px 10px",
              fontSize: 11,
              fontWeight: 600,
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--text2)",
              cursor: rows.length === 0 ? "default" : "pointer",
              opacity: rows.length === 0 ? 0.5 : 1,
            }}
          >
            <Download style={{ width: 12, height: 12 }} />
            Ekspor CSV
          </button>
        </div>
      </div>

      {/* Table */}
      <div style={{ overflowX: "auto", maxHeight: 360, overflowY: "auto" }}>
        {rows.length === 0 ? (
          <div style={{ padding: "42px 24px", textAlign: "center" }}>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>
              {query || catFilter ? "Transaksi tidak ditemukan." : "Belum ada transaksi bulan ini."}
            </p>
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--muted)", textAlign: "left" }}>
                <th style={{ padding: "10px 18px", fontWeight: 600, fontSize: 11 }}>Tanggal</th>
                <th style={{ padding: "10px 12px", fontWeight: 600, fontSize: 11 }}>Kategori</th>
                <th style={{ padding: "10px 12px", fontWeight: 600, fontSize: 11 }}>Catatan</th>
                <th style={{ padding: "10px 12px", fontWeight: 600, fontSize: 11 }}>Akun</th>
                <th style={{ padding: "10px 12px", fontWeight: 600, fontSize: 11, textAlign: "right" }}>Jumlah</th>
                <th style={{ padding: "10px 14px", width: 40 }} />
              </tr>
            </thead>
            <tbody>
              {rows.map((tx) => (
                <tr
                  key={tx.id}
                  className="hover:bg-[var(--surface)] transition-colors"
                  style={{ borderBottom: "1px solid var(--border)" }}
                >
                  <td style={{ padding: "10px 18px", color: "var(--text2)", whiteSpace: "nowrap" }}>
                    {fmtDate(tx.date)}
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <div className="flex items-center gap-2">
                      <CatIcon name={tx.category} size={14} />
                      <CategoryBadge cat={tx.category} />
                    </div>
                  </td>
                  <td
                    style={{
                      padding: "10px 12px",
                      color: "var(--text)",
                      maxWidth: 220,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {tx.note || tx.category}
                  </td>
                  <td style={{ padding: "10px 12px", color: "var(--muted)", whiteSpace: "nowrap" }}>
                    {accountMap[tx.id] ?? "Bank Jago"}
                  </td>
                  <td
                    style={{
                      padding: "10px 12px",
                      textAlign: "right",
                      fontWeight: 700,
                      fontVariantNumeric: "tabular-nums",
                      whiteSpace: "nowrap",
                      color: tx.type === "income" ? "var(--income)" : "var(--expense)",
                    }}
                  >
                    {tx.type === "income" ? "+" : "-"} {toRupiah(tx.amount)}
                  </td>
                  <td style={{ padding: "10px 14px", textAlign: "right" }}>
                    <div style={{ position: "relative", display: "inline-block" }} ref={openMenu === tx.id ? menuRef : undefined}>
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
                          display: "inline-flex",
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
                            top: 24,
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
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
            {editingId ? "Ubah Transaksi" : "Catat Transaksi"}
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
            {(["expense", "income"] as TxType[]).map((t) => (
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
                  backgroundColor: txType === t ? "var(--accent)" : "transparent",
                  color: txType === t ? "#fff" : "var(--muted)",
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
              {editingId ? "Simpan Perubahan" : "Simpan Transaksi"}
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
