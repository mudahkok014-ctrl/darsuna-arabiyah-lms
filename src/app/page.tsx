import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Database,
  Layers,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { ArabicText } from "@/components/ArabicText";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

interface TrackRow {
  id: string | number;
  title?: string | null;
  name?: string | null;
  arabic_title?: string | null;
  title_ar?: string | null;
  arabic_name?: string | null;
  slug?: string | null;
  description?: string | null;
  summary?: string | null;
  level?: string | null;
  category?: string | null;
  price?: number | string | null;
  duration?: string | null;
  period?: string | null;
  features?: string[] | string | null;
  is_popular?: boolean | null;
  is_featured?: boolean | null;
  sort_order?: number | null;
  order_index?: number | null;
}

interface NormalizedTrack {
  id: string;
  title: string;
  arabicTitle: string | null;
  description: string;
  level: string | null;
  duration: string | null;
  priceLabel: string | null;
  features: string[];
  isFeatured: boolean;
}

const HIGHLIGHTS = [
  {
    icon: BookOpen,
    title: "Kurikulum Bertahap",
    arabic: "مَنْهَجٌ مُتَدَرِّجٌ",
    description:
      "Materi disusun sistematis dari pengenalan huruf, kosa kata inti, hingga kaidah Nahwu dan Sharaf.",
  },
  {
    icon: Compass,
    title: "Fokus Pemahaman Kontekstual",
    arabic: "فَهْمٌ سِيَاقِيٌّ",
    description:
      "Belajar membaca teks Arab gundul dan memahami makna ayat serta literatur klasik secara alami.",
  },
  {
    icon: MessageCircle,
    title: "Latihan Muhadatsah Aktif",
    arabic: "تَدْرِيبُ المُحَادَثَةِ",
    description:
      "Pendampingan praktik percakapan sehari-hari dengan pelafalan fasih dan koreksi langsung.",
  },
] as const;

function formatPrice(price: number | string | null | undefined): string | null {
  if (price === null || price === undefined || price === "") {
    return null;
  }
  if (typeof price === "number") {
    if (price === 0) return "Gratis";
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);
  }
  const numeric = Number(price);
  if (!Number.isNaN(numeric) && price.trim() !== "") {
    if (numeric === 0) return "Gratis";
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(numeric);
  }
  return price;
}

function parseFeatures(features: string[] | string | null | undefined): string[] {
  if (Array.isArray(features)) {
    return features.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof features === "string") {
    return features
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeTrack(row: TrackRow): NormalizedTrack {
  return {
    id: String(row.id),
    title: row.title?.trim() || row.name?.trim() || "Paket Belajar",
    arabicTitle:
      row.arabic_title?.trim() ||
      row.title_ar?.trim() ||
      row.arabic_name?.trim() ||
      null,
    description:
      row.description?.trim() ||
      row.summary?.trim() ||
      "Program pembelajaran bahasa Arab terstruktur dengan pendampingan intensif.",
    level: row.level?.trim() || row.category?.trim() || null,
    duration: row.duration?.trim() || row.period?.trim() || null,
    priceLabel: formatPrice(row.price),
    features: parseFeatures(row.features),
    isFeatured: Boolean(row.is_popular ?? row.is_featured),
  };
}

function TracksSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-stone-200 bg-white p-7 shadow-sm"
        >
          <div className="mb-4 h-6 w-24 rounded-full bg-stone-200" />
          <div className="mb-2 h-7 w-3/4 rounded bg-stone-200" />
          <div className="mb-6 h-5 w-1/2 rounded bg-stone-100" />
          <div className="space-y-2">
            <div className="h-4 w-full rounded bg-stone-100" />
            <div className="h-4 w-5/6 rounded bg-stone-100" />
          </div>
          <div className="mt-8 h-11 w-full rounded-xl bg-stone-200" />
        </div>
      ))}
    </div>
  );
}

async function TracksSection() {
  if (!isSupabaseConfigured || !supabase) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-8 text-stone-800">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Database className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-stone-900">
              Koneksi Supabase Belum Dikonfigurasi
            </h3>
            <p className="text-sm leading-relaxed text-stone-700">
              Isi{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs text-amber-900">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              dan{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs text-amber-900">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              di file{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs text-amber-900">
                .env.local
              </code>{" "}
              lalu muat ulang halaman ini untuk menampilkan daftar paket dari
              tabel{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs text-amber-900">
                tracks
              </code>
              .
            </p>
            <p className="text-xs text-stone-600">
              Pastikan tabel <code className="font-mono">tracks</code> sudah
              memiliki policy <code className="font-mono">SELECT</code> untuk
              peran <code className="font-mono">anon</code> (jika RLS aktif).
            </p>
          </div>
        </div>
      </div>
    );
  }

  const { data, error } = await supabase.from("tracks").select("*");

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-red-900">
        <div className="flex items-start gap-4">
          <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold">
              Gagal Memuat Data Paket dari Supabase
            </h3>
            <p className="text-sm text-red-800">{error.message}</p>
            {error.hint && (
              <p className="text-xs font-mono text-red-900">{error.hint}</p>
            )}
            <p className="text-xs text-red-700">
              Periksa apakah tabel <code className="font-mono">tracks</code>{" "}
              tersedia pada schema <code className="font-mono">public</code> dan
              dapat diakses oleh peran <code className="font-mono">anon</code>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const rows = (data ?? []) as TrackRow[];
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <Layers className="mx-auto mb-3 h-8 w-8 text-[#0F2C59]" />
        <h3 className="text-lg font-semibold text-slate-900">
          Belum Ada Paket Tersedia
        </h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          Tabel <code className="font-mono">tracks</code> di Supabase saat ini
          masih kosong. Tambahkan baris paket belajar untuk menampilkannya di
          sini.
        </p>
      </div>
    );
  }

  const tracks = [...rows]
    .sort((a, b) => {
      const orderA = a.sort_order ?? a.order_index ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.sort_order ?? b.order_index ?? Number.MAX_SAFE_INTEGER;
      return orderA - orderB;
    })
    .map(normalizeTrack);

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {tracks.map((track) => (
        <article
          key={track.id}
          className={`flex flex-col justify-between rounded-2xl border bg-white p-7 transition-shadow hover:shadow-lg ${
            track.isFeatured
              ? "border-[#0F2C59] ring-2 ring-amber-400 shadow-md"
              : "border-slate-200 shadow-sm"
          }`}
        >
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              {track.level ? (
                <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-[#0F2C59]">
                  {track.level}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  Program Resmi
                </span>
              )}

              {track.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-[#0F2C59]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Rekomendasi
                </span>
              )}
            </div>

            {track.arabicTitle && (
              <ArabicText
                as="p"
                size="lg"
                className="mb-1 font-semibold text-[#163A70]"
              >
                {track.arabicTitle}
              </ArabicText>
            )}

            <h3 className="text-xl font-bold tracking-tight text-slate-900">
              {track.title}
            </h3>

            {track.priceLabel && (
              <p className="mt-3 text-2xl font-extrabold text-[#0F2C59]">
                {track.priceLabel}
              </p>
            )}

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {track.description}
            </p>

            {track.features.length > 0 && (
              <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-5">
                {track.features.map((feature, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-slate-700"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F2C59]" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-7 pt-4">
            {track.duration && (
              <div className="mb-4 flex items-center gap-2 text-xs font-medium text-slate-500">
                <Clock className="h-4 w-4 text-[#0F2C59]" />
                <span>Durasi: {track.duration}</span>
              </div>
            )}
            <Link
              href={`/checkout/${track.id}`}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
                track.isFeatured
                  ? "bg-amber-400 text-[#0F2C59] hover:bg-amber-300"
                  : "bg-[#0F2C59] text-white hover:bg-[#163A70]"
              }`}
            >
              Pilih Paket
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-3">
            <Image
              src="/logo-darsuna.png"
              alt="Logo Darsuna Arabiyah"
              width={44}
              height={44}
              className="h-11 w-11 rounded-xl object-contain"
              priority
            />
            <div>
              <span className="block text-base font-bold tracking-tight text-[#0F2C59]">
                Darsuna Arabiyah
              </span>
              <ArabicText size="sm" className="block text-xs text-[#163A70]">
                دَرْسُنَا العَرَبِيَّة
              </ArabicText>
            </div>
          </div>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 sm:flex">
            <a href="#keunggulan" className="transition hover:text-[#0F2C59]">
              Keunggulan
            </a>
            <a href="#paket" className="transition hover:text-[#0F2C59]">
              Paket Belajar
            </a>
            <Link
              href="/login"
              className="transition hover:text-[#0F2C59]"
            >
              Masuk
            </Link>
            <a
              href="#paket"
              className="rounded-xl bg-[#0F2C59] px-4 py-2 font-semibold text-white transition hover:bg-[#163A70]"
            >
              Mulai Belajar
            </a>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-[#0F2C59] via-[#163A70] to-[#0A1D3B] text-white">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm text-amber-300">
              <Sparkles className="h-4 w-4" />
              <span>Platform Pembelajaran Bahasa Arab Terstruktur</span>
            </div>

            <ArabicText
              as="p"
              size="2xl"
              className="mb-4 font-semibold text-amber-400"
            >
              أَهْلًا وَسَهْلًا فِي دَرْسِنَا العَرَبِيَّة
            </ArabicText>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Kuasai Bahasa Arab dari Dasar hingga Mahir dengan Metode Sistematis
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-blue-100 sm:text-lg">
              Darsuna Arabiyah memadukan kaidah Nahwu-Sharaf, pemahaman bacaan,
              dan latihan percakapan aktif agar Anda mampu memahami Al-Qur&apos;an,
              kitab berbahasa Arab, dan komunikasi modern dengan percaya diri.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <a
                href="#paket"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-bold text-[#0F2C59] shadow-sm transition hover:bg-amber-300 sm:w-auto"
              >
                Lihat Paket Belajar
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#keunggulan"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/15 sm:w-auto"
              >
                Pelajari Metode Kami
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Keunggulan Section */}
      <section id="keunggulan" className="mx-auto max-w-6xl px-6 py-20">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="text-xs font-bold tracking-widest text-[#0F2C59] uppercase">
            Mengapa Darsuna Arabiyah
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Belajar Terarah, Nyaman, dan Terukur
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Setiap jalur belajar dirancang agar mudah diikuti pemula maupun
            pembelajar lanjutan yang ingin memperdalam tata bahasa Arab.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#0F2C59]">
                  <Icon className="h-6 w-6" />
                </div>
                <ArabicText
                  as="p"
                  size="md"
                  className="mb-1 font-semibold text-[#163A70]"
                >
                  {item.arabic}
                </ArabicText>
                <h3 className="text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tracks / Paket Belajar Section */}
      <section
        id="paket"
        className="border-t border-slate-200 bg-slate-100/70 py-20"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-widest text-[#0F2C59] uppercase">
                Jalur Pembelajaran
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Pilih Paket Darsuna Arabiyah
              </h2>
              <p className="mt-2 max-w-xl text-sm text-slate-600 sm:text-base">
                Daftar paket di bawah ini dimuat langsung dari tabel{" "}
                <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                  tracks
                </code>{" "}
                pada database Supabase Anda.
              </p>
            </div>
            <ArabicText
              as="p"
              size="lg"
              className="font-semibold text-[#0F2C59]"
            >
              اِخْتَرْ مَسَارَكَ التَّعْلِيمِيَّ
            </ArabicText>
          </div>

          <Suspense fallback={<TracksSkeleton />}>
            <TracksSection />
          </Suspense>
        </div>
      </section>

      {/* Footer / CTA */}
      <footer
        id="daftar"
        className="border-t border-slate-200 bg-white py-12 text-center"
      >
        <div className="mx-auto max-w-4xl px-6">
          <ArabicText
            as="p"
            size="lg"
            className="font-semibold text-[#0F2C59]"
          >
            مَعَ النَّجَاحِ وَالتَّوْفِيقِ فِي طَلَبِ العِلْمِ
          </ArabicText>
          <p className="mt-2 text-sm text-slate-600">
            Darsuna Arabiyah &mdash; Belajar Bahasa Arab Lebih Jelas dan
            Terstruktur.
          </p>
        </div>
      </footer>
    </div>
  );
}
