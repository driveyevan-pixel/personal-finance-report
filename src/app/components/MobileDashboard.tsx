"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  Archive,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Calendar,
  Car,
  ChevronLeft,
  CircleDot,
  Film,
  Gift,
  Heart,
  HeartPulse,
  Home,
  Moon,
  Pencil,
  PenLine,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Tag,
  Trash2,
  TrendingUp,
  Utensils,
  Wallet,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { AiAssistantCard } from "./AiAssistantCard";
import { useTheme } from "./ThemeProvider";
import {
  ArchiveModal,
  CAT_COLORS,
  CATEGORIES,
  ExpensesCategoryCard,
  fmtMonth,
  localToday,
  type MonthOption,
  monthsList,
  toShort,
} from "./shared";
import {
  fmtDate,
  monthKey,
  toRupiah,
  useMonthlySummary,
  type Transaction,
  type TxType,
} from "../hooks/useMonthlySummary";
import { useDailyExpenseChart } from "../hooks/useDailyExpenseChart";
import type { TransactionInput, UseTransactionsResult } from "../hooks/useTransactions";

const noopSubscribe = () => () => {};
const BUDGET_STORAGE_KEY = "keuanganku_monthly_budget";

function getMobileTodayLabel(): string {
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

function getDaysRemainingInMonth(todayIso: string): number {
  if (!todayIso) return 0;
  const [y, m, d] = todayIso.split("-").map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return Math.max(0, lastDay - d);
}

function CatIcon({ name, size = 20, color }: { name: string; size?: number; color?: string }) {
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

type Tab = "home" | "tambah" | "analisis";
type SummaryShape = ReturnType<typeof useMonthlySummary>;

// ─────────────────────────────────────────────────────────────────────────────
// Root
// ─────────────────────────────────────────────────────────────────────────────

export default function MobileDashboard({ txStore }: { txStore: UseTransactionsResult }) {
  const { theme, toggleTheme } = useTheme();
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
  const todayLabel = useSyncExternalStore(noopSubscribe, getMobileTodayLabel, () => "");
  const months = useMemo<MonthOption[]>(
    () => (clientToday ? monthsList() : []),
    [clientToday],
  );

  const [activeTab, setActiveTab] = useState<Tab>("home");
  const [periodOverride, setPeriodOverride] = useState<string | null>(null);
  const [txType, setTxType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [dateOverride, setDateOverride] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showArchive, setShowArchive] = useState(false);
  const [customBudget, setCustomBudget] = useState<number>(() => readStoredBudget());
  const [dismissedTip, setDismissedTip] = useState(false);

  const date = dateOverride ?? clientToday;
  const period = periodOverride ?? (clientToday ? monthKey(clientToday) : "");
  const summary = useMonthlySummary(transactions, period);

  const updateBudget = (next: number) => {
    setCustomBudget(next);
    try {
      if (next > 0) localStorage.setItem(BUDGET_STORAGE_KEY, String(next));
      else localStorage.removeItem(BUDGET_STORAGE_KEY);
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
      void updateTransaction(editingId, input);
    } else {
      void addTransaction(input);
    }
    resetForm();
    setActiveTab("home");
  };

  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    setTxType(tx.type);
    setAmount(String(tx.amount));
    setCategory(tx.category);
    setNote(tx.note);
    setDateOverride(tx.date);
    setFormError("");
    setActiveTab("tambah");
  };

  const remove = (id: string) => {
    if (!confirm("Hapus transaksi ini?")) return;
    void removeTransaction(id);
    if (editingId === id) resetForm();
  };

  const switchTab = (t: Tab) => {
    if (t === "tambah") resetForm();
    setActiveTab(t);
  };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg)", color: "var(--text)" }}>
      <div className="pb-28">
        {error && (
          <div
            role="alert"
            style={{
              margin: "12px 16px 0",
              backgroundColor: "var(--expense-bg)",
              border: "1px solid var(--expense)",
              borderRadius: 12,
              padding: "10px 14px",
              fontSize: 13,
              color: "var(--expense)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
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
              style={{ background: "transparent", border: "none", color: "var(--expense)", cursor: "pointer", display: "flex" }}
            >
              <X style={{ width: 14, height: 14 }} />
            </button>
          </div>
        )}

        {activeTab === "home" && (
          <div key="home" className="kk-tab-in">
            <BerandaTab
              theme={theme}
              toggleTheme={toggleTheme}
              todayLabel={todayLabel}
              todayIso={clientToday}
              summary={summary}
              transactions={transactions}
              loading={loading}
              customBudget={customBudget}
              onUpdateBudget={updateBudget}
              dismissedTip={dismissedTip}
              onDismissTip={() => setDismissedTip(true)}
              onOpenArchive={() => setShowArchive(true)}
              hasArchives={archivedMonths.length > 0}
              onEdit={startEdit}
              onRemove={remove}
              onViewAll={() => setActiveTab("analisis")}
            />
          </div>
        )}

        {activeTab === "tambah" && (
          <div key="tambah" className="kk-tab-in">
            <CatatTab
              txType={txType}
              setTxType={(t) => {
                setTxType(t);
                setCategory("");
              }}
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
                setActiveTab("home");
              }}
            />
          </div>
        )}

        {activeTab === "analisis" && (
          <div key="analisis" className="kk-tab-in">
            <AnalisisTab
              period={period}
              months={months}
              setPeriod={setPeriodOverride}
              summary={summary}
              transactions={transactions}
              customBudget={customBudget}
              onEdit={startEdit}
              onRemove={remove}
              archivedMonths={archivedMonths}
              onArchive={(month) => {
                if (confirm(`Arsipkan semua transaksi ${fmtMonth(month)}? Bulan ini akan direset ke 0.`)) {
                  void archiveMonth(month);
                }
              }}
              onShowArchive={() => setShowArchive(true)}
            />
          </div>
        )}
      </div>

      <BottomNav activeTab={activeTab} onTabChange={switchTab} />

      {showArchive && (
        <ArchiveModal
          archivedMonths={archivedMonths}
          getArchivedTransactions={getArchivedTransactions}
          onClose={() => setShowArchive(false)}
          fullScreen
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BottomNav — 3 items: Beranda | + Catat | Analisis
// ─────────────────────────────────────────────────────────────────────────────

function BottomNav({ activeTab, onTabChange }: { activeTab: Tab; onTabChange: (t: Tab) => void }) {
  const tabs: { key: Tab; label: string; isCta?: boolean }[] = [
    { key: "home", label: "Beranda" },
    { key: "tambah", label: "Catat", isCta: true },
    { key: "analisis", label: "Analisis" },
  ];

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed z-50 flex items-center justify-around liquid-glass"
      style={{
        left: 14,
        right: 14,
        bottom: "max(12px, env(safe-area-inset-bottom))",
        borderRadius: 28,
        border: "1px solid var(--glass-border)",
        height: 66,
      }}
    >
      {tabs.map(({ key, label, isCta }) => {
        const active = activeTab === key;
        return (
          <button
            key={key}
            type="button"
            className="kk-pressable"
            onClick={() => onTabChange(key)}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: isCta ? 3 : 4,
              padding: isCta ? "0 0 2px" : "8px 0 6px",
              border: "none",
              cursor: "pointer",
              backgroundColor: "transparent",
            }}
          >
            {isCta ? (
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 99,
                  backgroundColor: "var(--accent)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: -12,
                  boxShadow: "0 4px 14px rgba(217, 107, 39, 0.45)",
                }}
              >
                <Plus style={{ width: 22, height: 22, color: "#fff" }} />
              </div>
            ) : (
              <div
                style={{
                  padding: "4px 14px",
                  borderRadius: 99,
                  backgroundColor: active ? "var(--accent-dim)" : "transparent",
                  transition: "background-color 0.2s",
                }}
              >
                {key === "home" ? (
                  <Home style={{ width: 20, height: 20, color: active ? "var(--accent)" : "var(--muted)" }} />
                ) : (
                  <BarChart3 style={{ width: 20, height: 20, color: active ? "var(--accent)" : "var(--muted)" }} />
                )}
              </div>
            )}
            <span
              style={{
                fontSize: 11,
                fontWeight: active ? 700 : 500,
                lineHeight: 1,
                color: active ? "var(--accent)" : "var(--muted)",
              }}
            >
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. BERANDA TAB
// ─────────────────────────────────────────────────────────────────────────────

function BerandaTab({
  theme,
  toggleTheme,
  todayLabel,
  todayIso,
  summary,
  transactions,
  loading,
  customBudget,
  onUpdateBudget,
  dismissedTip,
  onDismissTip,
  onOpenArchive,
  hasArchives,
  onEdit,
  onRemove,
  onViewAll,
}: {
  theme: "light" | "dark";
  toggleTheme: () => void;
  todayLabel: string;
  todayIso: string;
  summary: SummaryShape;
  transactions: Transaction[];
  loading: boolean;
  customBudget: number;
  onUpdateBudget: (n: number) => void;
  dismissedTip: boolean;
  onDismissTip: () => void;
  onOpenArchive: () => void;
  hasArchives: boolean;
  onEdit: (tx: Transaction) => void;
  onRemove: (id: string) => void;
  onViewAll: () => void;
}) {
  const chart7d = useDailyExpenseChart(transactions);

  const effectiveBudget = customBudget > 0 ? customBudget : summary.income;
  const remaining = effectiveBudget > 0 ? effectiveBudget - summary.expense : summary.balance;
  const usedPct = effectiveBudget > 0 ? Math.min(100, Math.round((summary.expense / effectiveBudget) * 100)) : 0;
  const daysLeft = getDaysRemainingInMonth(todayIso);

  const savingRate = summary.income > 0 ? Math.round((summary.balance / summary.income) * 100) : 0;
  const healthStatus =
    summary.income === 0
      ? "Belum ada pemasukan"
      : savingRate >= 20
      ? "Sangat Sehat"
      : savingRate >= 0
      ? "Cukup Stabil"
      : "Defisit";

  const topCat = summary.byCategory[0];
  const shortInsight = topCat
    ? `Pengeluaran terbesar bulan ini di ${topCat[0]} (${toRupiah(topCat[1])}). Cek tab Analisis untuk tips hemat!`
    : "Catat pengeluaran harianmu untuk melihat pola belanja dan tips hemat otomatis.";

  const handleEditBudget = () => {
    const raw = prompt(
      "Masukkan target anggaran bulanan (Rp), atau kosongkan untuk mengikuti total pemasukan:",
      customBudget > 0 ? String(customBudget) : "",
    );
    if (raw === null) return;
    const cleaned = Number(raw.replace(/[^\d]/g, ""));
    onUpdateBudget(Number.isFinite(cleaned) && cleaned > 0 ? cleaned : 0);
  };

  return (
    <div style={{ opacity: loading ? 0.6 : 1, transition: "opacity 0.3s", padding: "14px 16px 0" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 99,
              backgroundColor: "var(--accent)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 16,
              fontWeight: 800,
              flexShrink: 0,
              boxShadow: "0 2px 8px rgba(217, 107, 39, 0.35)",
            }}
          >
            K
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", lineHeight: 1.2 }}>
              KeuanganKu
            </div>
            <div style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.3 }}>{todayLabel}</div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Theme switch pill */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
            style={{
              width: 48,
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

          {hasArchives && (
            <button
              type="button"
              onClick={onOpenArchive}
              aria-label="Lihat arsip transaksi"
              style={{
                width: 34,
                height: 34,
                borderRadius: 99,
                backgroundColor: "var(--card)",
                border: "1px solid var(--border)",
                color: "var(--text2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <Archive style={{ width: 15, height: 15 }} />
            </button>
          )}
        </div>
      </div>

      {/* Hero Budget / Balance Card */}
      <div
        style={{
          backgroundColor: "var(--card)",
          border: "1px solid var(--border)",
          borderRadius: 18,
          padding: "16px 16px 14px",
          boxShadow: "var(--shadow-sm)",
          marginBottom: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)" }}>
            {effectiveBudget > 0 ? "Sisa Anggaran Bulan Ini" : "Saldo Bulan Ini"}
          </span>
          <button
            type="button"
            onClick={handleEditBudget}
            aria-label="Atur target anggaran"
            style={{
              display: "flex",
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
            Anggaran
          </button>
        </div>

        <p
          style={{
            fontSize: 26,
            fontWeight: 800,
            color: remaining < 0 ? "var(--expense)" : "var(--text)",
            fontVariantNumeric: "tabular-nums",
            margin: "0 0 2px",
            lineHeight: 1.15,
          }}
        >
          {toRupiah(remaining)}
        </p>
        <p style={{ fontSize: 11, color: "var(--muted)", margin: "0 0 10px" }}>
          {effectiveBudget > 0
            ? `Sisa dari anggaran ${toRupiah(effectiveBudget)}`
            : "Ketuk Anggaran untuk menetapkan batas bulanan"}
        </p>

        {/* Progress Bar */}
        <div style={{ height: 7, borderRadius: 99, backgroundColor: "var(--surface2)", overflow: "hidden", marginBottom: 6 }}>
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
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 11, color: "var(--muted)" }}>
          <span>{usedPct}% terpakai</span>
          <span>Sisa {daysLeft} hari lagi</span>
        </div>
      </div>

      {/* Pemasukan & Pengeluaran + Tingkat Tabungan */}
      <div
        style={{
          backgroundColor: "var(--card)",
          border: "1px solid var(--border)",
          borderRadius: 16,
          padding: "12px 16px",
          boxShadow: "var(--shadow-sm)",
          marginBottom: 12,
        }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
          <div style={{ backgroundColor: "var(--income-bg)", borderRadius: 12, padding: "10px 12px" }}>
            <div style={{ fontSize: 11, color: "var(--text2)", fontWeight: 500, marginBottom: 4 }}>Pemasukan</div>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <ArrowUpRight style={{ width: 14, height: 14, color: "var(--income)", flexShrink: 0 }} />
              <span style={{ fontSize: 14, fontWeight: 700, color: "var(--income)", fontVariantNumeric: "tabular-nums" }}>
                {toRupiah(summary.income)}
              </span>
            </div>
          </div>
          <div style={{ backgroundColor: "var(--expense-bg)", borderRadius: 12, padding: "10px 12px" }}>
            <div style={{ fontSize: 11, color: "var(--text2)", fontWeight: 500, marginBottom: 4 }}>Pengeluaran</div>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <ArrowDownRight style={{ width: 14, height: 14, color: "var(--expense)", flexShrink: 0 }} />
              <span style={{ fontSize: 14, fontWeight: 700, color: "var(--expense)", fontVariantNumeric: "tabular-nums" }}>
                {toRupiah(summary.expense)}
              </span>
            </div>
          </div>
        </div>
        <div style={{ textAlign: "center", fontSize: 11, color: "var(--text2)", fontWeight: 500, padding: "2px 0" }}>
          Tingkat Tabungan: <strong style={{ color: "var(--text)" }}>{savingRate}%</strong>{summary.income > 0 ? ` (${healthStatus})` : ""}
        </div>
      </div>

      {/* Tren Pengeluaran 7 Hari (Bar Chart) */}
      <div
        style={{
          backgroundColor: "var(--card)",
          border: "1px solid var(--border)",
          borderRadius: 16,
          padding: "14px 14px 10px",
          boxShadow: "var(--shadow-sm)",
          marginBottom: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>Tren Pengeluaran 7 Hari</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)", fontVariantNumeric: "tabular-nums" }}>
            {toRupiah(chart7d.totalExpense)}
          </span>
        </div>
        <div style={{ height: 130 }}>
          {chart7d.points.every((p) => p.expense === 0) ? (
            <div
              style={{
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 10,
                border: "1px dashed var(--border2)",
              }}
            >
              <span style={{ fontSize: 12, color: "var(--muted)" }}>Belum ada pengeluaran 7 hari terakhir</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart7d.points} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "var(--chart-tick)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--accent-dim)" }}
                  formatter={(v: unknown) => [toRupiah(Number(v)), "Pengeluaran"]}
                  contentStyle={{
                    fontSize: 11,
                    borderRadius: 10,
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--border)",
                    color: "var(--text)",
                  }}
                />
                <Bar dataKey="expense" fill="var(--accent)" radius={[6, 6, 0, 0]} maxBarSize={28} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Wawasan AI Singkat Banner */}
      {!dismissedTip && (
        <div
          style={{
            backgroundColor: "var(--accent-dim)",
            border: "1px solid var(--border)",
            borderRadius: 14,
            padding: "11px 12px",
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
            marginBottom: 16,
          }}
        >
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 8,
              backgroundColor: "var(--card)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              marginTop: 1,
            }}
          >
            <Sparkles style={{ width: 13, height: 13, color: "var(--accent)" }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text)", marginBottom: 2 }}>
              Wawasan AI Singkat
            </div>
            <p style={{ fontSize: 11, color: "var(--text2)", lineHeight: 1.45, margin: 0 }}>
              {shortInsight}
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup wawasan singkat"
            onClick={onDismissTip}
            style={{
              background: "transparent",
              border: "none",
              color: "var(--muted)",
              cursor: "pointer",
              padding: 2,
              display: "flex",
              flexShrink: 0,
            }}
          >
            <X style={{ width: 14, height: 14 }} />
          </button>
        </div>
      )}

      {/* Transaksi Terbaru */}
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>Transaksi Terbaru</span>
          <button
            type="button"
            onClick={onViewAll}
            style={{
              fontSize: 12,
              color: "var(--accent)",
              fontWeight: 600,
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            Lihat Semua
            <ArrowRight style={{ width: 13, height: 13 }} />
          </button>
        </div>

        {summary.recent.length === 0 ? (
          <div style={{ padding: "24px 0", textAlign: "center", backgroundColor: "var(--card)", borderRadius: 14, border: "1px solid var(--border)" }}>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>Belum ada transaksi.</p>
          </div>
        ) : (
          <div style={{ backgroundColor: "var(--card)", borderRadius: 16, border: "1px solid var(--border)", padding: "0 14px", boxShadow: "var(--shadow-sm)" }}>
            {summary.recent.slice(0, 5).map((tx, idx, arr) => (
              <TxRow
                key={tx.id}
                tx={tx}
                isLast={idx === arr.length - 1}
                onEdit={onEdit}
                onRemove={onRemove}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TxRow
// ─────────────────────────────────────────────────────────────────────────────

function TxRow({
  tx,
  isLast,
  onEdit,
  onRemove,
}: {
  tx: Transaction;
  isLast?: boolean;
  onEdit: (tx: Transaction) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "11px 0",
        borderBottom: isLast ? "none" : "1px solid var(--border)",
      }}
    >
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: "var(--surface)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <CatIcon name={tx.category} size={17} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", lineHeight: 1.25, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {tx.category}
        </p>
        <p style={{ fontSize: 11, color: "var(--muted)", margin: "2px 0 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {tx.note ? `${tx.note} • ${fmtDate(tx.date)}` : fmtDate(tx.date)}
        </p>
      </div>
      <span
        style={{
          fontSize: 13,
          fontWeight: 700,
          fontVariantNumeric: "tabular-nums",
          flexShrink: 0,
          color: tx.type === "income" ? "var(--income)" : "var(--expense)",
        }}
      >
        {tx.type === "income" ? "+" : "-"} {toRupiah(tx.amount)}
      </span>
      <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
        <button
          type="button"
          aria-label="Edit transaksi"
          onClick={() => onEdit(tx)}
          style={{
            padding: 6,
            borderRadius: 8,
            backgroundColor: "var(--surface)",
            border: "1px solid var(--border)",
            color: "var(--text2)",
            cursor: "pointer",
            display: "flex",
          }}
        >
          <Pencil style={{ width: 12, height: 12 }} />
        </button>
        <button
          type="button"
          aria-label="Hapus transaksi"
          onClick={() => onRemove(tx.id)}
          style={{
            padding: 6,
            borderRadius: 8,
            backgroundColor: "var(--expense-bg)",
            border: "none",
            color: "var(--expense)",
            cursor: "pointer",
            display: "flex",
          }}
        >
          <Trash2 style={{ width: 12, height: 12 }} />
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. CATAT TAB
// ─────────────────────────────────────────────────────────────────────────────

const QUICK_AMOUNTS = [
  { label: "+10rb", value: 10_000 },
  { label: "+20rb", value: 20_000 },
  { label: "+50rb", value: 50_000 },
  { label: "+100rb", value: 100_000 },
];

function CatatTab({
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
  const numericAmount = Number(amount.replace(/[^\d]/g, "")) || 0;

  const addQuick = (val: number) => {
    setAmount(String(numericAmount + val));
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px 10px" }}>
        <button
          type="button"
          aria-label="Kembali ke Beranda"
          onClick={onCancel}
          style={{
            width: 34,
            height: 34,
            borderRadius: 99,
            border: "1px solid var(--border)",
            backgroundColor: "var(--card)",
            color: "var(--text2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <ChevronLeft style={{ width: 16, height: 16 }} />
        </button>
        <span style={{ fontSize: 16, fontWeight: 700, color: "var(--text)" }}>
          {editingId ? "Ubah Transaksi" : "Catat Transaksi"}
        </span>
        <div style={{ width: 34 }} />
      </div>

      <form onSubmit={submit} style={{ padding: "0 16px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Segmented pill toggle */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 4,
            backgroundColor: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 99,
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
                  borderRadius: 99,
                  padding: "9px 12px",
                  fontSize: 13,
                  fontWeight: 600,
                  border: "none",
                  cursor: "pointer",
                  backgroundColor: active ? "var(--accent)" : "transparent",
                  color: active ? "#fff" : "var(--text2)",
                }}
              >
                {t === "expense" ? "Pengeluaran" : "Pemasukan"}
              </button>
            );
          })}
        </div>

        {/* Big centered amount input + quick chips */}
        <div
          style={{
            backgroundColor: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 18,
            padding: "16px 14px",
            boxShadow: "var(--shadow-sm)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 6, width: "100%" }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: "var(--muted)" }}>Rp</span>
            <input
              aria-label="Nominal transaksi"
              type="text"
              inputMode="numeric"
              value={numericAmount > 0 ? numericAmount.toLocaleString("id-ID") : ""}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="0"
              style={{
                width: 190,
                border: "none",
                outline: "none",
                background: "transparent",
                fontSize: 32,
                fontWeight: 800,
                color: "var(--text)",
                textAlign: "center",
                fontVariantNumeric: "tabular-nums",
              }}
            />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
            {QUICK_AMOUNTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => addQuick(item.value)}
                style={{
                  borderRadius: 99,
                  padding: "5px 11px",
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
                padding: "5px 11px",
                fontSize: 11,
                fontWeight: 600,
                backgroundColor: "var(--surface)",
                border: "1px solid var(--border)",
                color: "var(--muted)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <RotateCcw style={{ width: 10, height: 10 }} />
              Reset
            </button>
          </div>
        </div>

        {/* Category grid */}
        <div>
          <p style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", margin: "0 0 10px" }}>
            Kategori
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
            {CATEGORIES[txType].map((c) => {
              const active = category === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    padding: "14px 8px 12px",
                    borderRadius: 16,
                    backgroundColor: active ? "var(--accent-dim)" : "var(--card)",
                    border: `1.5px solid ${active ? "var(--accent)" : "var(--border)"}`,
                    cursor: "pointer",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      backgroundColor: active ? "var(--card)" : "var(--surface)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <CatIcon name={c} size={18} color={active ? "var(--accent)" : CAT_COLORS[c]} />
                  </div>
                  <span style={{ fontSize: 11, color: active ? "var(--accent)" : "var(--text2)", fontWeight: 600 }}>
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
            backgroundColor: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 14,
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <PenLine style={{ width: 15, height: 15, color: "var(--muted)", flexShrink: 0 }} />
          <input
            aria-label="Catatan transaksi"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan: Makan siang, ojek, dll..."
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              fontSize: 13,
              color: "var(--text)",
            }}
          />
        </div>

        {/* Date */}
        <div
          style={{
            backgroundColor: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 14,
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Calendar style={{ width: 15, height: 15, color: "var(--muted)", flexShrink: 0 }} />
          <input
            aria-label="Tanggal transaksi"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              fontSize: 13,
              color: "var(--text)",
            }}
          />
        </div>

        {error && (
          <p role="alert" style={{ fontSize: 12, color: "var(--expense)", textAlign: "center", margin: 0 }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          style={{
            borderRadius: 14,
            padding: "15px",
            backgroundColor: "var(--accent)",
            color: "#fff",
            fontSize: 15,
            fontWeight: 700,
            border: "none",
            cursor: "pointer",
            boxShadow: "0 4px 14px rgba(217, 107, 39, 0.35)",
          }}
        >
          {editingId ? "Simpan Perubahan" : "Simpan Transaksi"}
        </button>
      </form>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. ANALISIS & WAWASAN AI TAB
// ─────────────────────────────────────────────────────────────────────────────

function AnalisisTab({
  period,
  months,
  setPeriod,
  summary,
  transactions,
  customBudget,
  onEdit,
  onRemove,
  archivedMonths,
  onArchive,
  onShowArchive,
}: {
  period: string;
  months: MonthOption[];
  setPeriod: (v: string) => void;
  summary: SummaryShape;
  transactions: Transaction[];
  customBudget: number;
  onEdit: (tx: Transaction) => void;
  onRemove: (id: string) => void;
  archivedMonths: string[];
  onArchive: (month: string) => void;
  onShowArchive: () => void;
}) {
  const monthTxs = summary.monthTxs
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));

  const savingRate = summary.income > 0 ? Math.round((summary.balance / summary.income) * 100) : 0;
  const isHealthy = summary.income > 0 && savingRate >= 20;
  const isDeficit = summary.balance < 0;

  const pacingBase = customBudget > 0 ? customBudget : summary.expense;

  return (
    <div style={{ padding: "16px 16px 0" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12 }}>
        <p style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", margin: 0 }}>Analisis &amp; AI</p>
        <select
          aria-label="Pilih bulan analisis"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          style={{
            borderRadius: 10,
            padding: "6px 10px",
            fontSize: 12,
            outline: "none",
            backgroundColor: "var(--card)",
            border: "1px solid var(--border)",
            color: "var(--text)",
            fontWeight: 600,
          }}
        >
          {months.map((m) => (
            <option key={m.key} value={m.key}>{m.label}</option>
          ))}
        </select>
      </div>

      {/* Financial Health Status Banner */}
      <div
        style={{
          backgroundColor: isDeficit ? "var(--expense-bg)" : isHealthy ? "var(--income-bg)" : "var(--accent-dim)",
          border: "1px solid var(--border)",
          borderRadius: 14,
          padding: "11px 14px",
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 14,
        }}
      >
        <Heart
          style={{
            width: 18,
            height: 18,
            color: isDeficit ? "var(--expense)" : isHealthy ? "var(--income)" : "var(--accent)",
            flexShrink: 0,
          }}
        />
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text)" }}>Kondisi Keuangan</div>
          <div style={{ fontSize: 11, color: "var(--text2)" }}>
            {summary.income === 0
              ? "Belum ada pemasukan bulan ini"
              : isDeficit
              ? `Defisit (${toRupiah(summary.balance)})`
              : `${isHealthy ? "Sehat" : "Cukup Stabil"} (${savingRate}% Ditabung)`}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Category Donut */}
        <ExpensesCategoryCard
          byCategory={summary.byCategory}
          totalExpense={summary.totalExpense}
          period={period}
          months={months}
          onPeriodChange={setPeriod}
        />

        {/* Pacing Anggaran Kategori */}
        {summary.byCategory.length > 0 && (
          <div
            style={{
              backgroundColor: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 16,
              padding: "16px 18px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginBottom: 12 }}>
              Pacing Anggaran Kategori
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {summary.byCategory.slice(0, 4).map(([name, spent]) => {
                const pct = pacingBase > 0 ? Math.min(100, Math.round((spent / pacingBase) * 100)) : 0;
                return (
                  <div key={name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 9,
                        backgroundColor: "var(--surface)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <CatIcon name={name} size={15} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                        <span style={{ fontWeight: 600, color: "var(--text)" }}>{name}</span>
                        <span style={{ color: "var(--text2)", fontVariantNumeric: "tabular-nums" }}>
                          <strong>{toShort(spent)}</strong> / {toShort(pacingBase)}
                        </span>
                      </div>
                      <div style={{ height: 6, borderRadius: 99, backgroundColor: "var(--surface2)", overflow: "hidden" }}>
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
                    <span style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", width: 32, textAlign: "right" }}>
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* AI Assistant */}
        <AiAssistantCard
          income={summary.income}
          expense={summary.expense}
          balance={summary.balance}
          byCategory={summary.byCategory}
          transactions={transactions}
          period={period}
        />

        {/* Archive & Reset + History */}
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, gap: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>Riwayat Bulan Ini</span>
            <div style={{ display: "flex", gap: 6 }}>
              {archivedMonths.length > 0 && (
                <button
                  type="button"
                  onClick={onShowArchive}
                  style={{
                    fontSize: 11,
                    padding: "6px 10px",
                    borderRadius: 8,
                    backgroundColor: "var(--surface)",
                    border: "1px solid var(--border)",
                    color: "var(--text2)",
                    cursor: "pointer",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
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
                  padding: "6px 10px",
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

          {monthTxs.length === 0 ? (
            <div style={{ padding: "24px 0", textAlign: "center", backgroundColor: "var(--card)", borderRadius: 14, border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>Belum ada transaksi bulan ini.</p>
            </div>
          ) : (
            <div style={{ backgroundColor: "var(--card)", borderRadius: 16, border: "1px solid var(--border)", padding: "0 14px", boxShadow: "var(--shadow-sm)" }}>
              {monthTxs.map((tx, idx) => (
                <TxRow
                  key={tx.id}
                  tx={tx}
                  isLast={idx === monthTxs.length - 1}
                  onEdit={onEdit}
                  onRemove={onRemove}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
