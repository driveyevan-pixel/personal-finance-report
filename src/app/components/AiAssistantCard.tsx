"use client";

import { useRef, useState } from "react";
import { ArrowUp, Bot, HelpCircle, Lightbulb, Sparkles, TrendingUp } from "lucide-react";
import { toRupiah } from "../hooks/useMonthlySummary";
import type { Transaction } from "../hooks/useMonthlySummary";

// ─── Types ────────────────────────────────────────────────────────────────────

interface FinancialContext {
  income: number;
  expense: number;
  balance: number;
  byCategory: [string, number][];
  transactions: Transaction[];
  period: string;
  budget?: number;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
}

// ─── Suggested questions ──────────────────────────────────────────────────────

const SUGGESTIONS: { label: string; icon: "tip" | "trend" | "help" }[] = [
  { label: "Tips hemat pengeluaran", icon: "tip" },
  { label: "Prediksi sisa bulan", icon: "trend" },
  { label: "Berapa sisa anggaran?", icon: "help" },
];

// ─── Answer engine ────────────────────────────────────────────────────────────

const CAT_TIPS: Record<string, (pct: number) => string> = {
  Hiburan: (p) => p > 25
    ? `Hiburan sudah ${p}% dari pengeluaranmu — coba batasi langganan streaming atau hangout jadi 15% dan sisihkan sisanya ke tabungan.`
    : `Hiburan masih di angka ${p}%, cukup aman. Tetap pasang batas mingguan supaya nggak kebablasan.`,
  Makanan: (p) => p > 30
    ? `Makanan makan porsi ${p}% pengeluaran — coba meal prep 3x seminggu dan kurangi pesan antar biar hemat 30–40%.`
    : `Porsi makan ${p}% masih oke. Kalau mau lebih irit, kurangi jajan kopi atau makan di luar 1–2x seminggu.`,
  Transport: (p) => p > 20
    ? `Transport mencapai ${p}% — pertimbangkan pakai transportasi umum atau gabung rute perjalanan biar ongkos lebih hemat.`
    : `Transport masih wajar di ${p}%. Manfaatkan promo langganan atau rute tercepat untuk jaga efisiensi.`,
  Belanja: (p) => p > 25
    ? `Belanja tembus ${p}%! Pakai aturan tunggu 24 jam sebelum checkout barang non-esensial agar belanja impulsif berkurang.`
    : `Belanja di ${p}% masih terkendali. Tetap bedakan mana kebutuhan pokok dan keinginan ya.`,
  Kesehatan: () =>
    "Pengeluaran kesehatan termasuk prioritas. Manfaatkan BPJS atau asuransi kantor untuk kontrol rutin agar lebih hemat.",
};

function getCatTip(cat: string, pct: number): string {
  const fn = CAT_TIPS[cat];
  return fn
    ? fn(pct)
    : `Coba pasang batas harian atau mingguan khusus kategori ${cat} dan evaluasi tiap akhir pekan.`;
}

function localAnswer(q: string, ctx: FinancialContext): string {
  const lower = q.toLowerCase();
  const { income, expense, balance, byCategory, transactions, period, budget } = ctx;
  const hasMonthData = income > 0 || expense > 0;

  if (transactions.length === 0 || !hasMonthData) {
    return `Belum ada transaksi tercatat untuk periode ${period || "ini"}. Catat transaksi dulu supaya aku bisa bantu analisis!`;
  }

  const top1 = byCategory[0];
  const savingRate = income > 0 ? Math.round((balance / income) * 100) : 0;
  const spendRate = income > 0 ? Math.round((expense / income) * 100) : 0;
  const top1Pct = top1 && expense > 0 ? Math.round((top1[1] / expense) * 100) : 0;

  if (/prediksi|proyeksi|akhir bulan/.test(lower)) {
    const now = new Date();
    const day = Math.max(1, now.getDate());
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const avgDaily = Math.round(expense / day);
    const projected = avgDaily * daysInMonth;
    const cap = budget && budget > 0 ? budget : income;
    const status = cap > 0 && projected > cap
      ? `Berisiko melebihi batas sebesar ${toRupiah(projected - cap)}.`
      : `Masih dalam batas aman!`;
    return `Rata-rata pengeluaran harianmu ${toRupiah(avgDaily)}/hari, sehingga proyeksi total akhir bulan sekitar ${toRupiah(projected)}. ${status}`;
  }

  if (/anggaran|budget/.test(lower)) {
    const cap = budget && budget > 0 ? budget : income;
    if (cap <= 0) {
      return `Belum ada anggaran atau pemasukan tercatat bulan ini. Atur target anggaran di kartu atas untuk memantau sisa batasmu.`;
    }
    const rem = cap - expense;
    const usedPct = Math.round((expense / cap) * 100);
    return rem >= 0
      ? `Sisa anggaran bulan ini ${toRupiah(rem)} dari total ${toRupiah(cap)} (${usedPct}% terpakai). Pertahankan ritme belanjamu!`
      : `Anggaran bulan ini sudah terlewati ${toRupiah(Math.abs(rem))} (${usedPct}% terpakai). Coba tahan pengeluaran di ${top1 ? top1[0] : "kategori terbesar"}.`;
  }

  if (/hemat|tips|boros|saran|atur/.test(lower)) {
    if (!top1) {
      return "Belum ada pengeluaran tercatat bulan ini, jadi belum ada kategori yang perlu dipangkas. Pertahankan pola pemasukanmu!";
    }
    return `Pengeluaran terbesarmu ada di ${top1[0]} (${top1Pct}%, ${toRupiah(top1[1])}). ${getCatTip(top1[0], top1Pct)}`;
  }

  if (/rekap|total|ringkasan|pengeluaran|berapa/.test(lower)) {
    const top3 = byCategory
      .slice(0, 3)
      .map(([cat, val], i) => `${i + 1}. ${cat} (${toRupiah(val)})`)
      .join(", ");
    return `Rekap bulan ini: pemasukan ${toRupiah(income)}, pengeluaran ${toRupiah(expense)}, dan sisa saldo ${toRupiah(balance)}.${top3 ? ` Top pengeluaran: ${top3}.` : ""}`;
  }

  if (/analisis|kondisi|sehat|evaluasi/.test(lower)) {
    if (income === 0) {
      return `Pengeluaranmu sudah ${toRupiah(expense)}, tapi pemasukan bulan ini masih Rp 0. Catat pemasukanmu dulu agar rasio keuangannya bisa dihitung.`;
    }
    let status: string;
    if (spendRate > 100) status = `Pengeluaranmu tembus ${spendRate}% dari pemasukan (defisit).`;
    else if (spendRate > 80) status = `Pengeluaran sudah ${spendRate}% dari pemasukan — cukup ketat, ruang nabungnya tipis.`;
    else if (spendRate > 50) status = `Pengeluaran ${spendRate}% dari pemasukan — kondisimu cukup stabil.`;
    else status = `Pengeluaran cuma ${spendRate}% dari pemasukan — keuanganmu sangat sehat!`;
    return `${status} Kamu berhasil menyisihkan ${savingRate}% (${toRupiah(balance)}) bulan ini.`;
  }

  if (/sisa|saldo|uangku/.test(lower)) {
    if (balance < 0) {
      return `Saldo bulan ini minus ${toRupiah(Math.abs(balance))}. Coba tekan pengeluaran di ${top1 ? top1[0] : "kategori terbesar"} agar arus kas kembali positif.`;
    }
    if (income === 0) {
      return `Saldo saat ini ${toRupiah(balance)} (belum ada pemasukan tercatat bulan ini).`;
    }
    const note = savingRate >= 20
      ? `Mantap, sudah melampaui target ideal tabungan 20%!`
      : `Target idealnya 20% — coba sisihkan sedikit lagi dari ${top1 ? top1[0] : "pengeluaran harian"}.`;
    return `Sisa saldo saat ini ${toRupiah(balance)} (${savingRate}% dari pemasukan tersimpan). ${note}`;
  }

  return `Coba tanyakan "Tips hemat pengeluaran", "Prediksi sisa bulan", "Berapa sisa anggaran?", atau "Analisis kondisi keuanganku".`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function AiAssistantCard({
  income,
  expense,
  balance,
  byCategory,
  transactions,
  period,
  budget,
}: FinancialContext) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const effectiveCap = budget && budget > 0 ? budget : income;
  const budgetPct = effectiveCap > 0 ? Math.round((expense / effectiveCap) * 100) : 0;
  const savingRate = income > 0 ? Math.round((balance / income) * 100) : 0;
  const topCat = byCategory[0]?.[0];

  const introSummary =
    expense === 0 && income === 0
      ? "Halo! Belum ada transaksi bulan ini. Catat transaksi pertamamu agar aku bisa memberi insight otomatis."
      : `Halo! Pengeluaranmu bulan ini di ${toRupiah(expense)}${effectiveCap > 0 ? ` (${budgetPct}% dari batas)` : ""}. ${income > 0 ? `Kamu berhasil menabung ${savingRate}% dari pemasukan!` : ""}${topCat ? ` Terbesar di ${topCat}.` : ""} Ada yang ingin ditanyakan?`;

  async function handleSend(text?: string) {
    const q = (text ?? input).trim();
    if (!q || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "user", text: q }]);
    setLoading(true);

    await new Promise((r) => setTimeout(r, 280));
    const answer = localAnswer(q, { income, expense, balance, byCategory, transactions, period, budget });

    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "assistant", text: answer }]);
    setLoading(false);
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  }

  return (
    <section
      style={{
        borderRadius: 16,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "var(--card)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", padding: "18px 20px", gap: 12 }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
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
                flexShrink: 0,
              }}
            >
              <Sparkles style={{ width: 14, height: 14, color: "var(--accent)" }} />
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>
              Wawasan KeuanganKu (AI)
            </span>
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              backgroundColor: "var(--income-bg)",
              color: "var(--income)",
              borderRadius: 99,
              padding: "3px 9px",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            Online
            <Sparkles style={{ width: 10, height: 10 }} />
          </span>
        </div>

        {/* Welcome bubble (when no chat yet) */}
        {messages.length === 0 ? (
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 14,
              padding: "12px 14px",
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: "var(--accent-dim)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Bot style={{ width: 17, height: 17, color: "var(--accent)" }} />
            </div>
            <p style={{ fontSize: 12, color: "var(--text)", lineHeight: 1.55, margin: 0 }}>
              {introSummary}
            </p>
          </div>
        ) : (
          <div
            style={{
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 8,
              maxHeight: 185,
              paddingRight: 2,
            }}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  display: "flex",
                  justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
                }}
              >
                {msg.role === "assistant" ? (
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 8, maxWidth: "92%" }}>
                    <div
                      style={{
                        flexShrink: 0,
                        width: 24,
                        height: 24,
                        borderRadius: 8,
                        backgroundColor: "var(--accent-dim)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginTop: 2,
                      }}
                    >
                      <Bot style={{ width: 13, height: 13, color: "var(--accent)" }} />
                    </div>
                    <p
                      style={{
                        fontSize: 12,
                        color: "var(--text)",
                        backgroundColor: "var(--surface)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                        padding: "8px 12px",
                        lineHeight: 1.55,
                        margin: 0,
                      }}
                    >
                      {msg.text}
                    </p>
                  </div>
                ) : (
                  <span
                    style={{
                      fontSize: 12,
                      color: "#fff",
                      backgroundColor: "var(--accent)",
                      borderRadius: 12,
                      padding: "7px 12px",
                      lineHeight: 1.5,
                      maxWidth: "85%",
                    }}
                  >
                    {msg.text}
                  </span>
                )}
              </div>
            ))}
            {loading && (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 8,
                    backgroundColor: "var(--accent-dim)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Bot style={{ width: 13, height: 13, color: "var(--accent)" }} />
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  {[0, 1, 2].map((n) => (
                    <span
                      key={n}
                      style={{
                        display: "inline-block",
                        width: 6,
                        height: 6,
                        borderRadius: 99,
                        backgroundColor: "var(--accent)",
                        animation: `kk-pulse 1.2s ease-in-out ${n * 0.2}s infinite`,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Quick prompt chips */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {SUGGESTIONS.map(({ label, icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => void handleSend(label)}
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: "var(--text2)",
                backgroundColor: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 99,
                padding: "5px 10px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              {icon === "tip" && <Lightbulb style={{ width: 11, height: 11, color: "var(--accent)" }} />}
              {icon === "trend" && <TrendingUp style={{ width: 11, height: 11, color: "var(--accent)" }} />}
              {icon === "help" && <HelpCircle style={{ width: 11, height: 11, color: "var(--accent)" }} />}
              {label}
            </button>
          ))}
        </div>

        {/* Input */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            backgroundColor: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: "6px 6px 6px 12px",
          }}
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tanyakan asisten keuangan..."
            disabled={loading}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              fontSize: 12,
              color: "var(--text)",
              opacity: loading ? 0.5 : 1,
            }}
            aria-label="Pertanyaan asisten keuangan"
          />
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={!input.trim() || loading}
            aria-label="Kirim pertanyaan"
            style={{
              flexShrink: 0,
              width: 30,
              height: 30,
              borderRadius: 8,
              backgroundColor: "var(--accent)",
              border: "none",
              cursor: !input.trim() || loading ? "default" : "pointer",
              opacity: !input.trim() || loading ? 0.4 : 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
            }}
          >
            <ArrowUp style={{ width: 14, height: 14 }} />
          </button>
        </div>
      </div>

      <style>{`
        @keyframes kk-pulse {
          0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </section>
  );
}
