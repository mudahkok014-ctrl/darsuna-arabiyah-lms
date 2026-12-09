'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/lib/supabase';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  Printer,
  Send,
} from 'lucide-react';

interface ProfileRecord {
  id: string;
  full_name?: string | null;
}

interface LessonSummary {
  id: number | string;
  track_id: string;
}

interface CertificateRecord {
  id: number | string;
  user_id: string;
  certificate_type: string;
  track_name?: string | null;
  full_name_confirmed: string;
  birth_info?: string | null;
  status: string;
  certificate_file_url?: string | null;
}

export default function CertificatePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [muhadatsahDone, setMuhadatsahDone] = useState(false);
  const [nahwuDone, setNahwuDone] = useState(false);
  const [gelarCert, setGelarCert] = useState<CertificateRecord | null>(null);

  // Form Pengajuan Gelar Mitra
  const [confirmedName, setConfirmedName] = useState('');
  const [birthInfo, setBirthInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadCertStatus() {
      try {
        const supabase = getSupabaseClient();
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();
        if (!currentUser) {
          router.push('/login');
          return;
        }
        if (!isMounted) return;
        setUser(currentUser);

        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentUser.id)
          .maybeSingle();
        if (!isMounted) return;
        const typedProfile = (profileData as ProfileRecord | null) ?? null;
        setProfile(typedProfile);
        setConfirmedName(typedProfile?.full_name || '');

        // Ambil semua materi & progres siswa
        const { data: allLessons } = await supabase
          .from('lessons')
          .select('id, track_id');
        const { data: progress } = await supabase
          .from('user_progress')
          .select('lesson_id')
          .eq('user_id', currentUser.id)
          .eq('is_completed', true);

        if (!isMounted) return;

        const completedSet = new Set(
          (progress || []).map((p) => String(p.lesson_id))
        );
        const lessonList = (allLessons as LessonSummary[] | null) ?? [];
        const mLessons = lessonList.filter((l) => l.track_id === 'muhadatsah');
        const nLessons = lessonList.filter((l) => l.track_id === 'nahwu-shorof');

        setMuhadatsahDone(
          mLessons.length > 0 &&
            mLessons.every((l) => completedSet.has(String(l.id)))
        );
        setNahwuDone(
          nLessons.length > 0 &&
            nLessons.every((l) => completedSet.has(String(l.id)))
        );

        // Cek status pengajuan gelar non-akademik
        const { data: existingGelar } = await supabase
          .from('certificates')
          .select('*')
          .eq('user_id', currentUser.id)
          .eq('certificate_type', 'gelar_non_akademik')
          .maybeSingle();

        if (isMounted && existingGelar) {
          setGelarCert(existingGelar as CertificateRecord);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    void loadCertStatus();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleRequestGelar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);

    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('certificates')
        .insert({
          user_id: user.id,
          certificate_type: 'gelar_non_akademik',
          track_name: 'Program Lengkap Muhadatsah & Nahwu Shorof',
          full_name_confirmed: confirmedName,
          birth_info: birthInfo,
          status: 'processing',
        })
        .select()
        .single();

      if (error) {
        alert('Gagal mengajukan sertifikat: ' + error.message);
      } else {
        setGelarCert(data as CertificateRecord);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan tidak terduga.';
      alert('Gagal mengajukan sertifikat: ' + message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-slate-500">Memeriksa kelulusan...</div>;
  }

  const eligibleForGelar = muhadatsahDone && nahwuDone;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-blue-900 print:hidden"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Dashboard
        </Link>

        {/* BAGIAN 1: SERTIFIKAT RESMI BERGELAR NON-AKADEMIK (LEMBAGA MITRA) */}
        <section className="bg-white rounded-2xl border-2 border-amber-400 p-6 md:p-8 shadow-sm print:hidden">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-11 h-11 rounded-xl bg-blue-950 text-amber-400 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                Pencapaian Tertinggi (Lembaga Mitra Resmi)
              </span>
              <h1 className="text-xl font-bold text-blue-950">
                Sertifikat Resmi Bergelar Non-Akademik
              </h1>
            </div>
          </div>

          {!eligibleForGelar ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-slate-700 font-bold text-sm">
                <Lock className="w-4 h-4 text-slate-500" />
                Syarat Pengajuan Gelar Belum Terpenuhi
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Untuk mendapatkan Sertifikat Resmi Bergelar Non-Akademik dari lembaga mitra kami, Anda wajib menyelesaikan 100% materi &amp; kuis pada <strong>kedua jalur kurikulum</strong>:
              </p>
              <div className="grid sm:grid-cols-2 gap-3 pt-1 text-xs font-semibold">
                <div
                  className={`p-3 rounded-lg border ${
                    muhadatsahDone
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  {muhadatsahDone ? '✓ Muhadatsah: Lulus 100%' : '○ Muhadatsah: Belum Selesai'}
                </div>
                <div
                  className={`p-3 rounded-lg border ${
                    nahwuDone
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  {nahwuDone ? '✓ Nahwu & Shorof: Lulus 100%' : '○ Nahwu & Shorof: Belum Selesai'}
                </div>
              </div>
            </div>
          ) : gelarCert ? (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
              {gelarCert.status === 'issued' && gelarCert.certificate_file_url ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-emerald-900 flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      Sertifikat Gelar Non-Akademik Sudah Terbit!
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Atas nama: <strong>{gelarCert.full_name_confirmed}</strong>
                    </p>
                  </div>
                  <a
                    href={gelarCert.certificate_file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-3 rounded-xl"
                  >
                    <Download className="w-4 h-4" />
                    Unduh Sertifikat Gelar (PDF)
                  </a>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-blue-800 shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-bold text-blue-950">
                      Pengajuan Sedang Diproses Lembaga Mitra
                    </p>
                    <p className="text-xs text-blue-800 mt-1 leading-relaxed">
                      Data kelulusan atas nama <strong>{gelarCert.full_name_confirmed}</strong> telah masuk ke antrean penerbitan sertifikat gelar non-akademik. File PDF resmi akan muncul di halaman ini setelah diterbitkan.
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleRequestGelar} className="space-y-4 bg-amber-50/60 p-5 rounded-xl border border-amber-200">
              <p className="text-xs text-slate-700 leading-relaxed">
                <strong>Mabruk!</strong> Anda telah menuntaskan kurikulum Muhadatsah dan Nahwu Shorof. Silakan konfirmasi biodata di bawah ini untuk pengajuan penerbitan sertifikat bergelar ke lembaga mitra:
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Lengkap &amp; Gelar Sebelumnya (Jika Ada)
                  </label>
                  <input
                    type="text"
                    required
                    value={confirmedName}
                    onChange={(e) => setConfirmedName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tempat, Tanggal Lahir
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Kediri, 12 Mei 1998"
                    value={birthInfo}
                    onChange={(e) => setBirthInfo(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 bg-blue-950 hover:bg-blue-900 text-amber-400 font-bold text-xs px-5 py-3 rounded-xl transition"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Mengirim Pengajuan...' : 'Ajukan Penerbitan Sertifikat Bergelar'}
              </button>
            </form>
          )}
        </section>

        {/* BAGIAN 2: E-SERTIFIKAT HASIL BELAJAR OTOMATIS (DARSUNA ARABIYAH) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between print:hidden">
            <div>
              <h2 className="text-lg font-bold text-blue-950">
                E-Sertifikat Hasil Belajar (Darsuna Arabiyah)
              </h2>
              <p className="text-xs text-slate-500">
                Terbit otomatis setelah menuntaskan salah satu program kelas.
              </p>
            </div>
            {(muhadatsahDone || nahwuDone) && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 bg-blue-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-blue-800"
              >
                <Printer className="w-4 h-4" />
                Cetak / Simpan PDF
              </button>
            )}
          </div>

          {!muhadatsahDone && !nahwuDone ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Selesaikan 100% materi pada salah satu kelas (Muhadatsah atau Nahwu Shorof) untuk membuka E-Sertifikat Hasil Belajar Anda.
            </div>
          ) : (
            <div className="bg-white border-8 border-double border-blue-950 p-10 rounded-xl text-center shadow-md space-y-5">
              <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-amber-700">
                Darsuna Arabiyah Online Academy
              </p>
              <h3 className="text-3xl font-serif font-bold text-blue-950">
                SERTIFIKAT HASIL BELAJAR
              </h3>
              <p className="text-sm text-slate-600">Diberikan dengan bangga kepada:</p>
              <p className="text-2xl md:text-3xl font-bold text-slate-900 underline decoration-amber-400 decoration-2 underline-offset-8">
                {profile?.full_name || 'Siswa Darsuna Arabiyah'}
              </p>
              <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed pt-2">
                Telah menyelesaikan seluruh rangkaian pembelajaran dan evaluasi kompetensi pada program{' '}
                <strong>
                  {muhadatsahDone && nahwuDone
                    ? 'Muhadatsah & Nahwu Shorof'
                    : muhadatsahDone
                      ? 'Kelas Mandiri Muhadatsah'
                      : 'Kelas Mandiri Nahwu & Shorof'}
                </strong>{' '}
                dengan predikat <strong>Mumtaz (Lulus)</strong>.
              </p>
              <div className="pt-8 flex justify-around text-xs text-slate-600">
                <div>
                  <p className="font-bold text-slate-900">Diterbitkan Pada</p>
                  <p>{new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900">Direktur Program</p>
                  <p className="mt-6 font-bold text-blue-950 underline">Rasyid Ahm</p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
