"use client";

import { useEffect, useState } from "react";
import { AiAssistantCard } from "./AiAssistantCard";
import { useTheme } from "./ThemeProvider";
import {
  DailyExpenseChart,
  ExpensesCategoryCard,
  CategoryBadge,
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

// â”€â”€â”€ Constants â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const CATEGORIES: Record<TxType, string[]> = {
  income: ["Gaji", "Bonus", "Investasi", "Allowance", "Business", "Gift", "Lainnya"],
  expense: ["Makanan", "Transport", "Belanja", "Hiburan", "Kesehatan", "Lainnya"],
};

function CatIcon({ name, color }: { name: string; color: string }) {
  const s = { width: 22, height: 22 };
  const p = { fill: "none", stroke: color, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "Makanan": return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M18 8h1a4 4 0 0 1 0 8h-1"/><path {...p} d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line {...p} x1="6" y1="1" x2="6" y2="4"/><line {...p} x1="10" y1="1" x2="10" y2="4"/><line {...p} x1="14" y1="1" x2="14" y2="4"/></svg>;
    case "Transport": return <svg {...s} viewBox="0 0 24 24"><rect {...p} x="1" y="3" width="15" height="13" rx="2"/><path {...p} d="M16 8h4l3 3v5h-7V8z"/><circle {...p} cx="5.5" cy="18.5" r="2.5"/><circle {...p} cx="18.5" cy="18.5" r="2.5"/></svg>;
    case "Belanja": return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line {...p} x1="3" y1="6" x2="21" y2="6"/><path {...p} d="M16 10a4 4 0 0 1-8 0"/></svg>;
    case "Hiburan": return <svg {...s} viewBox="0 0 24 24"><polygon {...p} points="23 7 16 12 23 17 23 7"/><rect {...p} x="1" y="5" width="15" height="14" rx="2"/></svg>;
    case "Kesehatan": return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>;
    case "Gaji": return <svg {...s} viewBox="0 0 24 24"><rect {...p} x="2" y="7" width="20" height="14" rx="2"/><path {...p} d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><line {...p} x1="12" y1="12" x2="12" y2="16"/><line {...p} x1="10" y1="14" x2="14" y2="14"/></svg>;
    case "Bonus": return <svg {...s} viewBox="0 0 24 24"><polygon {...p} points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
    case "Investasi": return <svg {...s} viewBox="0 0 24 24"><polyline {...p} points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline {...p} points="17 6 23 6 23 12"/></svg>;
    case "Allowance": return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M20 12V22H4V12"/><path {...p} d="M22 7H2v5h20V7z"/><path {...p} d="M12 22V7"/><path {...p} d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path {...p} d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>;
    case "Business": return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline {...p} points="9 22 9 12 15 12 15 22"/></svg>;
    case "Gift": return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M20 12v10H4V12"/><path {...p} d="M22 7H2v5h20V7z"/><path {...p} d="M12 22V7"/><path {...p} d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path {...p} d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>;
    default: return <svg {...s} viewBox="0 0 24 24"><circle {...p} cx="12" cy="12" r="10"/><line {...p} x1="12" y1="8" x2="12" y2="12"/><line {...p} x1="12" y1="16" x2="12.01" y2="16"/></svg>;
  }
}

const monthKey = (iso: string) => iso.slice(0, 7);

// Theme-aware mobile palette â€” called with current theme each render
function getM(theme: "light" | "dark") {
  const dark = theme === "dark";
  return {
    bg:         dark ? "#181410" : "#FAF6F0",
    card:       dark ? "#231E18" : "#FFFFFF",
    surface:    dark ? "#302820" : "#F5F0EA",
    accent:     dark ? "#D08840" : "#B85820",
    accentDim:  dark ? "rgba(208,136,64,0.15)" : "rgba(184,88,32,0.10)",
    balanceBg:  dark ? "#2C2010" : "#4A2C1D",
    balanceFg:  "#FFFFFF",
    income:     dark ? "#68B87A" : "#2C7040",
    incomeBg:   dark ? "rgba(104,184,122,0.15)" : "#E6F4EC",
    expense:    dark ? "#E07860" : "#C03020",
    expenseBg:  dark ? "rgba(224,120,96,0.15)" : "#FDECEA",
    text:       dark ? "#F0E8DC" : "#1A1008",
    text2:      dark ? "#C8B8A0" : "#4A3828",
    muted:      dark ? "#9A8872" : "#6B5848",
    border:     dark ? "#3C3228" : "#EDE6DC",
    navBg:      dark ? "#231E18" : "#FFFFFF",
    navBorder:  dark ? "#3C3228" : "transparent",
    shadow:     dark ? "0 1px 6px rgba(0,0,0,0.4)" : "0 1px 8px rgba(0,0,0,0.07)",
    navShadow:  dark ? "0 -4px 20px rgba(0,0,0,0.5)" : "0 -4px 20px rgba(0,0,0,0.07)",
    iconBg:     dark ? "#302820" : "#F0EBE4",
  };
}

type Tab = "home" | "tambah" | "analisis";

// â”€â”€â”€ Root â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export default function MobileDashboard() {
  const { theme, toggleTheme } = useTheme();
  const { transactions, archivedMonths, addTransaction, updateTransaction, removeTransaction, archiveMonth, getArchivedTransactions } = useTransactions();
  const [activeTab, setActiveTab] = useState<Tab>("home");
  const [period, setPeriod] = useState("");
  const [months, setMonths] = useState<MonthOption[]>([]);
  const [txType, setTxType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [formError, setFormError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [todayLabel, setTodayLabel] = useState("");
  const [showArchive, setShowArchive] = useState(false);

  useEffect(() => {
    const now = new Date();
    const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    setDate(d);
    setPeriod(monthKey(d));
    setMonths(monthsList());
    setTodayLabel(
      new Date().toLocaleDateString("id-ID", {
        weekday: "short", day: "numeric", month: "long", year: "numeric",
      }),
    );
    setMounted(true);
  }, []);

  const summary = useMonthlySummary(transactions, period);

  const resetForm = () => {
    setEditingId(null); setTxType("expense");
    setAmount(""); setCategory(""); setNote(""); const _n = new Date(); setDate(`${_n.getFullYear()}-${String(_n.getMonth() + 1).padStart(2, "0")}-${String(_n.getDate()).padStart(2, "0")}`); setFormError("");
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
    setActiveTab("home");
  };

  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id); setTxType(tx.type); setAmount(String(tx.amount));
    setCategory(tx.category); setNote(tx.note); setDate(tx.date);
    setFormError(""); setActiveTab("tambah");
  };

  const remove = (id: string) => {
    void removeTransaction(id);
    if (editingId === id) resetForm();
  };

  const switchTab = (t: Tab) => {
    if (t === "tambah") resetForm();
    setActiveTab(t);
  };

  if (!mounted) return <div style={{ minHeight: "100vh", backgroundColor: getM("light").bg }} />;

  const M = getM(theme);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: M.bg, color: M.text }}>
      {/* â”€â”€ Scrollable page content â”€â”€ */}
      <div style={{ paddingBottom: 96 /* pb-24 = 6rem */ }}>

        {activeTab === "home" && (
          <HomeTab
            theme={theme} toggleTheme={toggleTheme} todayLabel={todayLabel}
            summary={summary} transactions={transactions}
            onEdit={startEdit} onRemove={remove}
          />
        )}

        {activeTab === "tambah" && (
          <TambahTab
            txType={txType} setTxType={(t) => { setTxType(t); setCategory(""); }}
            amount={amount} setAmount={setAmount}
            category={category} setCategory={setCategory}
            note={note} setNote={setNote}
            date={date} setDate={setDate}
            error={formError} submit={submit}
            editingId={editingId}
            onCancel={() => { resetForm(); setActiveTab("home"); }}
            theme={theme}
          />
        )}

        {activeTab === "analisis" && (
          <AnalisisTab
            theme={theme} period={period} months={months} setPeriod={setPeriod}
            summary={summary} transactions={transactions}
            onEdit={startEdit} onRemove={remove}
            archivedMonths={archivedMonths}
            onArchive={(month) => {
              if (confirm(`Arsipkan semua transaksi ${month}? Bulan ini akan direset ke 0.`)) {
                void archiveMonth(month);
              }
            }}
            onShowArchive={() => setShowArchive(true)}
          />
        )}

      </div>

      {/* â”€â”€ Bottom Nav â€” fixed, always visible â”€â”€ */}
      <BottomNav activeTab={activeTab} onTabChange={switchTab} theme={theme} />

      {showArchive && (
        <MobileArchiveModal
          archivedMonths={archivedMonths}
          getArchivedTransactions={getArchivedTransactions}
          onClose={() => setShowArchive(false)}
          theme={theme}
        />
      )}
    </div>
  );
}

// â”€â”€â”€ Bottom Nav â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function BottomNav({ activeTab, onTabChange, theme }: {
  activeTab: Tab; onTabChange: (t: Tab) => void; theme: "light" | "dark";
}) {
  const M = getM(theme);
  const tabs: { key: Tab; label: string; icon: (active: boolean) => React.ReactNode }[] = [
    {
      key: "home",
      label: "Home",
      icon: (active) => (
        <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? M.accent : "none"}
          stroke={active ? M.accent : M.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
          <polyline points="9 22 9 12 15 12 15 22"/>
        </svg>
      ),
    },
    {
      key: "tambah",
      label: "Tambah",
      icon: (active) => (
        <div style={{
          width: 44, height: 44, borderRadius: 99,
          backgroundColor: active ? M.accent : M.iconBg,
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: active ? `0 4px 14px rgba(217,107,39,0.4)` : "none",
          transition: "all 0.2s",
        }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke={active ? "#fff" : M.muted} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
        </div>
      ),
    },
    {
      key: "analisis",
      label: "Analisis",
      icon: (active) => (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke={active ? M.accent : M.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="20" x2="18" y2="10"/>
          <line x1="12" y1="20" x2="12" y2="4"/>
          <line x1="6"  y1="20" x2="6"  y2="14"/>
        </svg>
      ),
    },
  ];

  return (
    <nav style={{
      position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 50,
      backgroundColor: M.navBg,
      boxShadow: M.navShadow,
      borderTop: `1px solid ${M.navBorder}`,
      borderTopLeftRadius: 20, borderTopRightRadius: 20,
      display: "flex", justifyContent: "space-around", alignItems: "center",
      height: 68,
      paddingBottom: "env(safe-area-inset-bottom)",
    }}>
      {tabs.map(({ key, label, icon }) => {
        const active = activeTab === key;
        const isCta = key === "tambah";
        return (
          <button
            key={key}
            type="button"
            onClick={() => onTabChange(key)}
            style={{
              flex: 1,
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center",
              gap: isCta ? 0 : 4,
              padding: isCta ? "0 0 2px" : "8px 0 6px",
              border: "none", cursor: "pointer",
              backgroundColor: "transparent",
            }}
          >
            {/* Icon â€” with pill bg for non-CTA active state */}
            {isCta ? (
              icon(active)
            ) : (
              <div style={{
                padding: "5px 14px", borderRadius: 99,
                backgroundColor: active ? M.accentDim : "transparent",
                transition: "background-color 0.2s",
              }}>
                {icon(active)}
              </div>
            )}
            <span style={{
              fontSize: 11, fontWeight: active ? 700 : 500, lineHeight: 1,
              color: active ? M.accent : M.muted,
            }}>
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

// â”€â”€â”€ HOME tab â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type SummaryShape = ReturnType<typeof useMonthlySummary>;

function HomeTab({ theme, toggleTheme, todayLabel, summary, transactions, onEdit, onRemove }: {
  theme: "light" | "dark"; toggleTheme: () => void; todayLabel: string;
  summary: SummaryShape; transactions: Transaction[];
  onEdit: (tx: Transaction) => void; onRemove: (id: string) => void;
}) {
  const M = getM(theme);
  return (
    <div>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "16px 16px 12px",
        backgroundColor: M.bg,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 12,
            backgroundColor: M.accent, color: "#fff",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16, fontWeight: 700, flexShrink: 0,
          }}>K</div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: M.text, lineHeight: 1.3 }}>KeuanganKu</div>
            <div style={{ fontSize: 11, color: M.muted, lineHeight: 1.2 }}>{todayLabel}</div>
          </div>
        </div>
        <button type="button" onClick={toggleTheme} aria-label="Ganti tema" style={{
          width: 36, height: 36, borderRadius: 99,
          display: "flex", alignItems: "center", justifyContent: "center",
          backgroundColor: M.card, border: `1px solid ${M.border}`,
          color: M.muted, cursor: "pointer",
          boxShadow: M.shadow,
        }}>
          {theme === "dark"
            ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
            : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          }
        </button>
      </div>

      <div style={{ padding: "0 16px" }}>

        {/* Summary cards â€” 2 col */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
          <MiniCard theme={theme}
            label="Pemasukan" value={toRupiah(summary.income)}
            change={summary.prevIncome > 0
              ? `â–² ${Math.abs(Math.round(((summary.income - summary.prevIncome) / summary.prevIncome) * 100))}%`
              : undefined}
            variant="income"
          />
          <MiniCard theme={theme}
            label="Pengeluaran" value={toRupiah(summary.expense)}
            change={summary.prevExpense > 0
              ? `â–² ${Math.abs(Math.round(((summary.expense - summary.prevExpense) / summary.prevExpense) * 100))}%`
              : undefined}
            variant="expense"
          />
        </div>

        {/* Saldo card â€” dark brown */}
        <BalanceCard theme={theme} value={toRupiah(summary.balance)} />

        {/* Chart */}
        <div style={{ marginTop: 14 }}>
          <DailyExpenseChart transactions={transactions} theme={theme} />
        </div>

        {/* Recent transactions */}
        <div style={{ marginTop: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: M.text }}>Transaksi Terbaru</span>
            <span style={{ fontSize: 12, color: M.accent, fontWeight: 600 }}>Lihat Semua â†’</span>
          </div>
          {summary.recent.length === 0 ? (
            <div style={{
              padding: "32px 0", textAlign: "center",
              backgroundColor: M.card, borderRadius: 16,
              border: `1px solid ${M.border}`,
            }}>
              <p style={{ fontSize: 13, color: M.muted }}>Belum ada transaksi.</p>
            </div>
          ) : summary.recent.map((tx) => (
            <TxRow key={tx.id} tx={tx} theme={theme} onEdit={onEdit} onRemove={onRemove} />
          ))}
        </div>

      </div>
    </div>
  );
}

// â”€â”€â”€ Mini summary card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function MiniCard({ label, value, change, variant, theme }: {
  label: string; value: string; change?: string; variant: "income" | "expense"; theme: "light" | "dark";
}) {
  const M = getM(theme);
  const isIncome = variant === "income";
  const color  = isIncome ? M.income  : M.expense;
  const bgTint = isIncome ? M.incomeBg : M.expenseBg;
  return (
    <div style={{
      borderRadius: 18, padding: "14px 14px 12px",
      backgroundColor: M.card, border: `1px solid ${M.border}`,
      boxShadow: M.shadow,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: M.muted, fontWeight: 500 }}>{label}</span>
        <div style={{
          width: 28, height: 28, borderRadius: 9,
          backgroundColor: bgTint,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          {isIncome
            ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
            : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>
          }
        </div>
      </div>
      <p style={{ fontSize: 17, fontWeight: 700, color, fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>{value}</p>
      {change && (
        <span style={{
          display: "inline-block", marginTop: 5,
          fontSize: 10, fontWeight: 600, color, backgroundColor: bgTint,
          padding: "2px 8px", borderRadius: 99,
        }}>{change}</span>
      )}
    </div>
  );
}

// â”€â”€â”€ Balance card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function BalanceCard({ value, theme }: { value: string; theme: "light" | "dark" }) {
  const M = getM(theme);
  return (
    <div style={{
      borderRadius: 20, padding: "18px 20px",
      background: `linear-gradient(135deg, ${M.balanceBg} 0%, #2B1810 100%)`,
      display: "flex", alignItems: "center", gap: 14,
    }}>
      <div style={{
        width: 42, height: 42, borderRadius: 12, flexShrink: 0,
        backgroundColor: "rgba(255,255,255,0.12)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
          stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2"/>
          <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>
        </svg>
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", marginBottom: 3 }}>Saldo</p>
        <p style={{ fontSize: 22, fontWeight: 700, color: M.balanceFg, fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>{value}</p>
      </div>
      <span style={{
        fontSize: 11, fontWeight: 600,
        color: "rgba(255,255,255,0.9)", backgroundColor: "rgba(255,255,255,0.15)",
        padding: "4px 10px", borderRadius: 99,
      }}>â†‘ 4%</span>
    </div>
  );
}

// â”€â”€â”€ Transaction row â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function TxRow({ tx, onEdit, onRemove, theme }: {
  tx: Transaction; onEdit: (tx: Transaction) => void; onRemove: (id: string) => void; theme: "light" | "dark";
}) {
  const M = getM(theme);
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: "12px 0",
      borderBottom: `1px solid ${M.border}`,
    }}>
      <CategoryBadge cat={tx.category} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: M.text, lineHeight: 1.2 }}>{tx.category}</p>
        <p style={{ fontSize: 11, color: M.muted, marginTop: 1 }}>{fmtDate(tx.date)}</p>
      </div>
      <span style={{
        fontSize: 13, fontWeight: 700, fontVariantNumeric: "tabular-nums", flexShrink: 0,
        color: tx.type === "income" ? M.income : M.expense,
      }}>
        {tx.type === "income" ? "+" : "âˆ’"}{toRupiah(tx.amount)}
      </span>
      <button type="button" onClick={() => onEdit(tx)} style={{
        fontSize: 11, padding: "4px 8px", borderRadius: 7, flexShrink: 0,
        backgroundColor: M.surface, border: `1px solid ${M.border}`,
        color: M.text2, cursor: "pointer",
      }}>Edit</button>
      <button type="button" onClick={() => onRemove(tx.id)} style={{
        fontSize: 11, padding: "4px 8px", borderRadius: 7, flexShrink: 0,
        backgroundColor: M.expenseBg, border: "none",
        color: M.expense, cursor: "pointer",
      }}>Hapus</button>
    </div>
  );
}

// â”€â”€â”€ TAMBAH tab â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function TambahTab({ txType, setTxType, amount, setAmount, category, setCategory,
  note, setNote, date, setDate, error, submit, editingId, onCancel, theme }: {
  txType: TxType; setTxType: (t: TxType) => void;
  amount: string; setAmount: (v: string) => void;
  category: string; setCategory: (v: string) => void;
  note: string; setNote: (v: string) => void;
  date: string; setDate: (v: string) => void;
  error: string; submit: (e: React.FormEvent) => void;
  editingId: string | null; onCancel: () => void; theme: "light" | "dark";
}) {
  const M = getM(theme);
  const inp: React.CSSProperties = {
    width: "100%", outline: "none",
    boxSizing: "border-box",
    backgroundColor: M.card,
    border: `1px solid ${M.border}`,
    color: M.text, borderRadius: 14,
  };

  return (
    <div>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "16px 16px 10px",
        backgroundColor: M.bg,
      }}>
        <button type="button" onClick={onCancel} style={{
          width: 34, height: 34, borderRadius: 99,
          border: `1px solid ${M.border}`,
          backgroundColor: M.card,
          color: M.text2, display: "flex", alignItems: "center",
          justifyContent: "center", cursor: "pointer",
          boxShadow: M.shadow,
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <span style={{ fontSize: 16, fontWeight: 700, color: M.text }}>
          {editingId ? "Ubah Transaksi" : "Tambah Transaksi"}
        </span>
        {/* Calendar icon right side */}
        <div style={{ width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", color: M.muted }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
        </div>
      </div>

      <form onSubmit={submit} style={{ padding: "0 16px", display: "flex", flexDirection: "column", gap: 12 }}>

        {/* Type toggle â€” 2 big buttons */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {(["income", "expense"] as TxType[]).map((t) => {
            const active = txType === t;
            const isInc = t === "income";
            return (
              <button key={t} type="button" onClick={() => setTxType(t)} style={{
                borderRadius: 14, padding: "14px 12px",
                fontSize: 14, fontWeight: 600,
                border: `1.5px solid ${active ? (isInc ? M.income : M.expense) : M.border}`,
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                backgroundColor: active ? (isInc ? M.incomeBg : M.expenseBg) : M.card,
                color: active ? (isInc ? M.income : M.expense) : M.muted,
                boxShadow: active ? M.shadow : "none",
              }}>
                {isInc
                  ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
                  : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>
                }
                {isInc ? "Pemasukan" : "Pengeluaran"}
              </button>
            );
          })}
        </div>

        {/* Amount */}
        <div style={{ ...inp, padding: "14px 16px", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 20, color: M.muted, fontWeight: 500 }}>Rp</span>
          <input
            type="text" inputMode="numeric"
            value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
            placeholder="0"
            style={{
              flex: 1, border: "none", outline: "none", background: "transparent",
              fontSize: 24, fontWeight: 700, color: M.text, fontVariantNumeric: "tabular-nums",
            }}
          />
        </div>

        {/* Category select */}
        <div style={{ position: "relative" }}>
          <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", zIndex: 1 }}>
            <div style={{
              width: 26, height: 26, borderRadius: 8,
              backgroundColor: M.accentDim,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={M.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)}
            style={{ ...inp, padding: "14px 42px 14px 50px", fontSize: 14, appearance: "none", WebkitAppearance: "none" }}>
            <option value="">Pilih Kategori</option>
            {CATEGORIES[txType].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={M.muted} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </div>
        </div>

        {/* Note */}
        <div style={{ position: "relative" }}>
          <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <div style={{
              width: 26, height: 26, borderRadius: 8,
              backgroundColor: M.iconBg,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={M.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </div>
          </div>
          <input type="text" value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan (opsional)..."
            style={{ ...inp, padding: "14px 16px 14px 50px", fontSize: 14 }}
          />
        </div>

        {/* Date */}
        <div style={{ position: "relative" }}>
          <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <div style={{
              width: 26, height: 26, borderRadius: 8,
              backgroundColor: M.iconBg,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={M.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </div>
          </div>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
            style={{ ...inp, padding: "14px 42px 14px 50px", fontSize: 14 }}
          />
          <div style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={M.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
          </div>
        </div>

        {/* Submit */}
        <button type="submit" style={{
          borderRadius: 14, padding: "15px",
          backgroundColor: M.accent, color: "#fff",
          fontSize: 15, fontWeight: 700, border: "none", cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          marginTop: 2,
          boxShadow: `0 4px 14px rgba(217,107,39,0.35)`,
        }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
          {editingId ? "Simpan Perubahan" : "Simpan Transaksi"}
        </button>

        {error && <p style={{ fontSize: 12, color: M.expense, textAlign: "center" }}>{error}</p>}

        {/* Category quick-pick grid */}
        <div style={{ marginTop: 4 }}>
          <p style={{ fontSize: 13, fontWeight: 600, color: M.text, marginBottom: 12 }}>
            Kategori {txType === "income" ? "Pemasukan" : "Pengeluaran"}
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
            {CATEGORIES[txType].map((c) => (
              <button key={c} type="button" onClick={() => setCategory(c)} style={{
                display: "flex", flexDirection: "column", alignItems: "center", gap: 7,
                padding: "14px 8px 10px",
                borderRadius: 16,
                backgroundColor: category === c ? M.accentDim : M.card,
                border: `1.5px solid ${category === c ? M.accent : M.border}`,
                cursor: "pointer",
                boxShadow: category === c ? `0 2px 8px rgba(217,107,39,0.15)` : M.shadow,
              }}>
                <CatIcon name={c} color={category === c ? M.accent : M.muted} />
                <span style={{ fontSize: 12, color: category === c ? M.accent : M.text2, fontWeight: 600 }}>{c}</span>
              </button>
            ))}
          </div>
        </div>

      </form>
    </div>
  );
}

// â”€â”€â”€ ANALISIS tab â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function AnalisisTab({ theme, period, months, setPeriod, summary, transactions, onEdit, onRemove, archivedMonths, onArchive, onShowArchive }: {
  theme: "light" | "dark"; period: string; months: MonthOption[];
  setPeriod: (v: string) => void; summary: SummaryShape; transactions: Transaction[];
  onEdit: (tx: Transaction) => void; onRemove: (id: string) => void;
  archivedMonths: string[];
  onArchive: (month: string) => void;
  onShowArchive: () => void;
}) {
  const M = getM(theme);
  const monthTxs = summary.monthTxs.slice().sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div style={{ padding: "20px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <p style={{ fontSize: 16, fontWeight: 700, color: M.text }}>Analisis</p>
        <div style={{ display: "flex", gap: 8 }}>
          {archivedMonths.length > 0 && (
            <button type="button" onClick={onShowArchive} style={{
              fontSize: 12, padding: "7px 12px", borderRadius: 10,
              backgroundColor: M.surface, border: `1px solid ${M.border}`,
              color: M.text2, cursor: "pointer", fontWeight: 500,
            }}>&#x1F4E6; Arsip</button>
          )}
          <button type="button" onClick={() => onArchive(period)} style={{
            fontSize: 12, padding: "7px 12px", borderRadius: 10,
            backgroundColor: M.expense, border: "none",
            color: "#fff", cursor: "pointer", fontWeight: 600,
          }}>Reset Bulan</button>
        </div>
      </div>

      <div style={{ marginBottom: 14 }}>
        <ExpensesCategoryCard
          byCategory={summary.byCategory} totalExpense={summary.totalExpense}
          period={period} months={months} onPeriodChange={setPeriod}
        />
      </div>

      <div style={{ marginBottom: 14 }}>
        <DailyExpenseChart transactions={transactions} theme={theme} />
      </div>

      {/* AI Assistant */}
      <div style={{ marginBottom: 14 }}>
        <AiAssistantCard
          income={summary.income} expense={summary.expense} balance={summary.balance}
          byCategory={summary.byCategory} transactions={transactions} period={period}
        />
      </div>

      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: M.text }}>Riwayat Transaksi</span>
          <select value={period} onChange={(e) => setPeriod(e.target.value)} style={{
            borderRadius: 10, padding: "4px 10px", fontSize: 11, outline: "none",
            backgroundColor: M.card, border: `1px solid ${M.border}`, color: M.text2,
          }}>
            {months.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
          </select>
        </div>
        {monthTxs.length === 0 ? (
          <p style={{ fontSize: 13, color: M.muted, textAlign: "center", padding: "32px 0" }}>Belum ada transaksi.</p>
        ) : monthTxs.map((tx) => (
          <TxRow key={tx.id} tx={tx} theme={theme} onEdit={onEdit} onRemove={onRemove} />
        ))}
      </div>
    </div>
  );
}

// ─── Mobile Archive Modal ─────────────────────────────────────────────────────

const MONTH_NAMES_M = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

function fmtMonthM(ym: string) {
  const [y, m] = ym.split("-");
  return `${MONTH_NAMES_M[Number(m) - 1]} ${y}`;
}

function MobileArchiveModal({ archivedMonths, getArchivedTransactions, onClose, theme }: {
  archivedMonths: string[];
  getArchivedTransactions: (month: string) => Promise<Transaction[]>;
  onClose: () => void;
  theme: "light" | "dark";
}) {
  const M = getM(theme);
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
      position: "fixed", inset: 0, zIndex: 100,
      backgroundColor: M.bg, display: "flex", flexDirection: "column",
    }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "16px 16px 12px", borderBottom: `1px solid ${M.border}`,
        backgroundColor: M.bg, flexShrink: 0,
      }}>
        <button type="button" onClick={selectedMonth ? () => setSelectedMonth(null) : onClose} style={{
          width: 34, height: 34, borderRadius: 99, border: `1px solid ${M.border}`,
          backgroundColor: M.card, color: M.text2,
          display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <span style={{ fontSize: 16, fontWeight: 700, color: M.text }}>
          {selectedMonth ? fmtMonthM(selectedMonth) : "&#x1F4E6; Arsip Transaksi"}
        </span>
        <button type="button" onClick={onClose} style={{
          width: 34, height: 34, borderRadius: 99, border: `1px solid ${M.border}`,
          backgroundColor: M.card, color: M.text2,
          display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
          fontSize: 18,
        }}>×</button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {!selectedMonth ? (
          // Month list
          <div style={{ padding: "12px 0" }}>
            {archivedMonths.map((m) => (
              <button key={m} type="button" onClick={() => selectMonth(m)} style={{
                width: "100%", textAlign: "left", padding: "16px 20px",
                fontSize: 14, fontWeight: 600, color: M.text,
                backgroundColor: "transparent", border: "none",
                borderBottom: `1px solid ${M.border}`, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "space-between",
              }}>
                <span>{fmtMonthM(m)}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={M.muted} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </button>
            ))}
          </div>
        ) : loadingTxs ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 48 }}>
            <p style={{ fontSize: 13, color: M.muted }}>Memuat...</p>
          </div>
        ) : (
          <>
            {/* Summary */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, padding: "16px 16px 12px", borderBottom: `1px solid ${M.border}` }}>
              {[
                { label: "Pemasukan", value: toRupiah(income), color: M.income },
                { label: "Pengeluaran", value: toRupiah(expense), color: M.expense },
                { label: "Saldo", value: toRupiah(income - expense), color: M.text },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ backgroundColor: M.surface, borderRadius: 10, padding: "10px 12px" }}>
                  <p style={{ fontSize: 10, color: M.muted, marginBottom: 3 }}>{label}</p>
                  <p style={{ fontSize: 13, fontWeight: 700, color }}>{value}</p>
                </div>
              ))}
            </div>
            {/* Rows */}
            {archivedTxs.length === 0 ? (
              <p style={{ fontSize: 13, color: M.muted, textAlign: "center", padding: "32px 0" }}>Tidak ada transaksi.</p>
            ) : archivedTxs.map((tx) => (
              <div key={tx.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderBottom: `1px solid ${M.border}` }}>
                <CategoryBadge cat={tx.category} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 600, color: M.text }}>{tx.category}</p>
                  <p style={{ fontSize: 11, color: M.muted }}>{fmtDate(tx.date)}{tx.note ? ` · ${tx.note}` : ""}</p>
                </div>
                <span style={{ fontSize: 13, fontWeight: 700, flexShrink: 0, color: tx.type === "income" ? M.income : M.expense }}>
                  {tx.type === "income" ? "+" : "−"}{toRupiah(tx.amount)}
                </span>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}



