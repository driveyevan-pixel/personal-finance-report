"use client";

import { useRef, useState } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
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
}

interface Message {
  role: "user" | "assistant";
  text: string;
}

// ─── Suggested questions ──────────────────────────────────────────────────────

const SUGGESTIONS = [
  "Cara hemat pengeluaran bulan ini",
  "Analisis kondisi keuanganku",
  "Rekap bulan ini",
];

// ─── Answer engine ────────────────────────────────────────────────────────────

// Saran spesifik per kategori
const CAT_TIPS: Record<string, (pct: number) => string> = {
  Hiburan:   (p) => p > 30
    ? `Budget hiburan kamu ${p}% dari total — cukup besar. Coba batasi jadi 15-20% dan alihkan sisanya ke tabungan darurat.`
    : `Hiburan di ${p}%, masih oke. Tetap set batas mingguan biar nggak merembet.`,
  Makanan:   (p) => p > 35
    ? `Makanan makan ${p}% pengeluaran — coba meal prep 3x seminggu dan bawa bekal, bisa hemat 30-40%.`
    : `Pengeluaran makan ${p}%, cukup terkontrol. Kalau mau lebih hemat, kurangi makan di luar 1-2x seminggu.`,
  Transport: (p) => p > 25
    ? `Transport ${p}% dari pengeluaran — pertimbangkan carpool, transportasi umum, atau WFH kalau bisa.`
    : `Transport ${p}%, wajar. Kalau ingin ditekan, coba gabung perjalanan biar lebih efisien.`,
  Belanja:   (p) => p > 30
    ? `Belanja sampai ${p}%! Coba hapus app e-commerce dari homescreen seminggu — efektif banget buat tahan impuls.`
    : `Belanja ${p}%, aman. Tetap pakai aturan 24 jam sebelum checkout buat barang non-esensial.`,
  Kesehatan: (_) => `Pengeluaran kesehatan wajar. Manfaatkan BPJS untuk konsultasi dan beli obat generik untuk menekan biaya.`,
  Tagihan:   (p) => p > 30
    ? `Tagihan ${p}% — audit langganan yang jarang dipakai (streaming, aplikasi, gym). Bisa hemat lumayan.`
    : `Tagihan ${p}%, terkendali. Cek berkala apakah ada langganan yang bisa dicoret.`,
};

function getCatTip(cat: string, pct: number): string {
  const fn = CAT_TIPS[cat];
  return fn ? fn(pct) : `Coba buat batas anggaran harian/mingguan khusus untuk ${cat} dan review tiap minggu.`;
}

function localAnswer(q: string, ctx: FinancialContext): string {
  const lower = q.toLowerCase();
  const { income, expense, balance, byCategory, transactions, period } = ctx;

  if (transactions.length === 0) {
    return "Belum ada transaksi tercatat. Tambah dulu lewat tombol '+' biar aku bisa kasih saran yang tepat! 😊";
  }

  const top1 = byCategory[0];
  const savingRate = income > 0 ? Math.round((balance / income) * 100) : 0;
  const spendRate  = income > 0 ? Math.round((expense / income) * 100) : 0;
  const top1Pct    = top1 && expense > 0 ? Math.round((top1[1] / expense) * 100) : 0;

  // ── Intent: hemat / tips / boros / saran / atur ──
  if (/hemat|tips|boros|saran|atur/.test(lower)) {
    if (!top1) return "Tambah beberapa transaksi dulu ya, biar saranku lebih relevan! 😊";
    const tip = getCatTip(top1[0], top1Pct);
    const extra = byCategory[1]
      ? ` Urutan kedua: ${byCategory[1][0]} (${Math.round((byCategory[1][1] / expense) * 100)}%).`
      : "";
    return `Fokus ke ${top1[0]} dulu — itu ${top1Pct}% dari total pengeluaranmu.${extra} ${tip}`;
  }

  // ── Intent: rekap / total / ringkasan / berapa / pengeluaran ──
  if (/rekap|total|ringkasan|berapa|pengeluaran/.test(lower)) {
    const top3 = byCategory.slice(0, 3)
      .map(([cat, val], i) => `${i + 1}. ${cat} ${toRupiah(val)}`)
      .join(" · ");
    return `Bulan ini: pemasukan ${toRupiah(income)}, pengeluaran ${toRupiah(expense)}, sisa ${toRupiah(balance)}.${top3 ? ` Top pengeluaran: ${top3}.` : ""}`;
  }

  // ── Intent: analisis / kondisi / sehat / evaluasi ──
  if (/analisis|kondisi|sehat|evaluasi/.test(lower)) {
    if (income === 0) return "Belum ada pemasukan tercatat bulan ini — input dulu ya supaya aku bisa analisis kondisi keuanganmu.";
    let status: string;
    if (spendRate > 100) status = `⚠️ Pengeluaran melebihi pemasukan ${spendRate - 100}%! Ini perlu segera diperbaiki.`;
    else if (spendRate > 80) status = `🟡 Pengeluaran ${spendRate}% dari pemasukan — waspada, ruang menabungnya tipis banget.`;
    else if (spendRate > 50) status = `🟢 Pengeluaran ${spendRate}% dari pemasukan — cukup stabil, tapi masih bisa dioptimalkan.`;
    else                     status = `✅ Pengeluaran hanya ${spendRate}% dari pemasukan — kondisi keuangan sangat sehat!`;
    return `${status} Kamu berhasil menyimpan ${savingRate}% (${toRupiah(balance)}) bulan ini.`;
  }

  // ── Intent: sisa / saldo / uangku ──
  if (/sisa|saldo|uangku/.test(lower)) {
    if (balance < 0) return `Saldo bulan ini minus ${toRupiah(Math.abs(balance))} 😬 Pengeluaran terbesar di ${top1 ? top1[0] : "beberapa kategori"} — coba dipangkas dari situ.`;
    const msg = savingRate >= 20
      ? `Keren! Kamu menyimpan ${savingRate}% dari pemasukan. Pertimbangkan pindahkan sebagian ke rekening tabungan terpisah.`
      : savingRate > 0
      ? `Tersimpan ${savingRate}% dari pemasukan. Target idealnya 20% — coba kurangi sedikit dari ${top1 ? top1[0] : "pengeluaran terbesar"}.`
      : `Saldo hampir nol bulan ini. Cek kembali pengeluaran di ${top1 ? top1[0] : "semua kategori"} ya.`;
    return `Saldo saat ini ${toRupiah(balance)}. ${msg}`;
  }

  // ── Fallback ──
  return `Coba tanyakan: "cara hemat pengeluaran", "analisis kondisi keuanganku", "rekap bulan ini", atau "berapa saldo aku?". Aku siap bantu! 😊`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function AiAssistantCard({
  income,
  expense,
  balance,
  byCategory,
  transactions,
  period,
}: FinancialContext) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  async function handleSend(text?: string) {
    const q = (text ?? input).trim();
    if (!q || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setLoading(true);

    // ── OpenAI integration hook ──────────────────────────────────────────────
    // To use a real LLM: set NEXT_PUBLIC_OPENAI_KEY in your .env.local,
    // then replace the timeout below with an actual API call, e.g.:
    //
    // const res = await fetch("https://api.openai.com/v1/chat/completions", {
    //   method: "POST",
    //   headers: {
    //     "Content-Type": "application/json",
    //     Authorization: `Bearer ${process.env.NEXT_PUBLIC_OPENAI_KEY}`,
    //   },
    //   body: JSON.stringify({
    //     model: "gpt-4o-mini",
    //     messages: [
    //       { role: "system", content: `Kamu asisten keuangan KeuanganKu. Data bulan ${period}: pemasukan ${income}, pengeluaran ${expense}, saldo ${balance}.` },
    //       ...messages.map((m) => ({ role: m.role, content: m.text })),
    //       { role: "user", content: q },
    //     ],
    //   }),
    // });
    // const data = await res.json();
    // const answer = data.choices?.[0]?.message?.content ?? "Maaf, tidak ada respons.";
    // ────────────────────────────────────────────────────────────────────────

    await new Promise((r) => setTimeout(r, 500));
    const answer = localAnswer(q, { income, expense, balance, byCategory, transactions, period });

    setMessages((prev) => [...prev, { role: "assistant", text: answer }]);
    setLoading(false);
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  const hasMessages = messages.length > 0;

  return (
    <section
      style={{
        borderRadius: 20,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        minHeight: 240,
        // Dark chocolate card — same in both themes
        backgroundColor: "#1E1208",
        border: "1px solid rgba(180,120,60,0.2)",
      }}
    >
      {/* No ambient glow — removed decorative radial spotlight */}

      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          flex: 1,
          padding: 20,
          gap: 16,
        }}
      >
        {/* Status badge */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Sparkles style={{ width: 15, height: 15, color: "rgba(220,170,100,0.9)" }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: "rgba(220,170,100,0.9)" }}>
              Wawasan KeuanganKu
            </span>
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              backgroundColor: "rgba(80,160,80,0.25)",
              color: "rgba(160,230,160,0.95)",   /* was 0.9 — boost to pass 4.5:1 on dark brown */
              borderRadius: 99,
              padding: "2px 8px",
              border: "1px solid rgba(100,180,100,0.2)",
            }}
          >
            ● Online
          </span>
        </div>

        {/* Hero text — only when no messages */}
        {!hasMessages && (
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 13, color: "rgba(210,160,100,0.75)", marginBottom: 6 }}>
              Hai, KeuanganKu 👋
            </p>
            <h2
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: "rgba(248,238,220,0.96)",
                lineHeight: 1.3,
                marginBottom: 8,
              }}
            >
              Ada yang ingin kamu ketahui?
            </h2>
            <p style={{ fontSize: 12, color: "rgba(210,190,165,0.82)", lineHeight: 1.6 }}>
              Tanyakan sesuatu tentang kondisi keuangan dan kebiasaan pengeluaranmu.
            </p>

            {/* Suggestions */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSend(s)}
                  style={{
                    fontSize: 11,
                    color: "rgba(220,185,140,0.8)",
                    backgroundColor: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(180,130,70,0.2)",
                    borderRadius: 99,
                    padding: "4px 10px",
                    cursor: "pointer",
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Conversation */}
        {hasMessages && (
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              maxHeight: 160,
              paddingRight: 2,
            }}
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
                }}
              >
                {msg.role === "assistant" && (
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 8, maxWidth: "90%" }}>
                    <div
                      style={{
                        flexShrink: 0,
                        width: 20,
                        height: 20,
                        borderRadius: 99,
                        backgroundColor: "rgba(180,110,50,0.4)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginTop: 2,
                      }}
                    >
                      <Sparkles style={{ width: 11, height: 11, color: "rgba(220,170,110,0.9)" }} />
                    </div>
                    <p style={{ fontSize: 12, color: "rgba(230,215,195,0.9)", lineHeight: 1.6, margin: 0 }}>
                      {msg.text}
                    </p>
                  </div>
                )}
                {msg.role === "user" && (
                  <span
                    style={{
                      fontSize: 12,
                      color: "rgba(240,225,205,0.9)",
                      backgroundColor: "rgba(180,110,50,0.3)",
                      border: "1px solid rgba(180,120,60,0.2)",
                      borderRadius: 12,
                      padding: "5px 12px",
                      lineHeight: 1.5,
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
                    width: 20,
                    height: 20,
                    borderRadius: 99,
                    backgroundColor: "rgba(180,110,50,0.4)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Sparkles style={{ width: 11, height: 11, color: "rgba(220,170,110,0.9)" }} />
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
                        backgroundColor: "rgba(200,160,100,0.6)",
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

        {/* Input */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            backgroundColor: "rgba(255,255,255,0.07)",
            border: "1px solid rgba(180,130,70,0.22)",
            borderRadius: 99,
            padding: "7px 7px 7px 14px",
          }}
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tanyakan sesuatu..."
            disabled={loading}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              fontSize: 12,
              color: "rgba(240,225,205,0.9)",
              opacity: loading ? 0.5 : 1,
            }}
            aria-label="Pertanyaan keuangan"
          />
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
            aria-label="Kirim"
            style={{
              flexShrink: 0,
              width: 30,
              height: 30,
              borderRadius: 99,
              backgroundColor: "rgba(190,120,55,0.85)",
              border: "none",
              cursor: !input.trim() || loading ? "default" : "pointer",
              opacity: !input.trim() || loading ? 0.3 : 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "rgba(245,235,215,0.95)",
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
