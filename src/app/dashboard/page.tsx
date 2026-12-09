'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { getSupabaseClient } from '@/lib/supabase';
import {
  PlayCircle,
  Lock,
  CheckCircle2,
  Video,
  Award,
  Gamepad2,
  Sparkles,
  LogOut,
  Calendar,
} from 'lucide-react';

interface ProfileRecord {
  id: string;
  full_name?: string | null;
  whatsapp?: string | null;
  role?: string | null;
}

interface LessonRecord {
  id: number | string;
  track_id: string;
  order_index: number;
  title: string;
  has_snake_ladder?: boolean | null;
}

interface LiveScheduleRecord {
  id: number | string;
  title: string;
  schedule_time: string;
  zoom_link: string;
}

export default function StudentDashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [activeTracks, setActiveTracks] = useState<string[]>([]);
  const [hasGelarTrack, setHasGelarTrack] = useState(false);
  const [lessons, setLessons] = useState<LessonRecord[]>([]);
  const [completedIds, setCompletedIds] = useState<Array<number | string>>([]);
  const [schedules, setSchedules] = useState<LiveScheduleRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        const supabase = getSupabaseClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.push('/login');
          return;
        }

        // 1. Ambil profil siswa
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        if (!isMounted) return;
        setProfile((profileData as ProfileRecord | null) ?? null);

        // 2. Cek transaksi terverifikasi
        const { data: txData } = await supabase
          .from('transactions')
          .select('track_id')
          .eq('user_id', user.id)
          .eq('status', 'verified');

        if (!txData || txData.length === 0) {
          router.push('/');
          return;
        }

        const purchased = txData.map((t) => String(t.track_id));
        const isFullGelar =
          purchased.includes('bundling-gelar') ||
          (purchased.includes('muhadatsah') && purchased.includes('nahwu-shorof'));

        if (!isMounted) return;
        setHasGelarTrack(isFullGelar);

        const allowedLessonTracks: string[] = [];
        if (isFullGelar) {
          allowedLessonTracks.push('muhadatsah', 'nahwu-shorof');
        } else {
          if (purchased.includes('muhadatsah')) allowedLessonTracks.push('muhadatsah');
          if (purchased.includes('nahwu-shorof')) allowedLessonTracks.push('nahwu-shorof');
        }
        setActiveTracks(allowedLessonTracks);

        // 3. Ambil daftar materi sesuai paket aktif
        if (allowedLessonTracks.length > 0) {
          const { data: lessonData } = await supabase
            .from('lessons')
            .select('*')
            .in('track_id', allowedLessonTracks)
            .order('track_id', { ascending: true })
            .order('order_index', { ascending: true });

          if (isMounted && lessonData) {
            setLessons(lessonData as LessonRecord[]);
          }
        }

        // 4. Ambil progres belajar
        const { data: progressData } = await supabase
          .from('user_progress')
          .select('lesson_id')
          .eq('user_id', user.id)
          .eq('is_completed', true);

        if (isMounted && progressData) {
          setCompletedIds(progressData.map((p) => p.lesson_id as number | string));
        }

        // 5. Ambil jadwal Live Zoom
        const { data: zoomData } = await supabase
          .from('live_schedules')
          .select('*')
          .order('schedule_time', { ascending: true })
          .limit(2);

        if (isMounted && zoomData) {
          setSchedules(zoomData as LiveScheduleRecord[]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    void loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleLogout = async () => {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Memuat ruang belajar Darsuna Arabiyah...
      </div>
    );
  }

  const progressPercent =
    lessons.length > 0 ? Math.round((completedIds.length / lessons.length) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0F2C59] to-[#163A70] text-white py-4 px-4 border-b border-white/10">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image
              src="/logo-darsuna.png"
              alt="Logo Darsuna Arabiyah"
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl bg-white/95 p-0.5 object-contain shadow-sm"
              priority
            />
            <div>
              <p className="font-bold text-base leading-none">Darsuna Arabiyah</p>
              <p className="text-xs text-blue-100 mt-1">
                Ahlan wa Sahlan, {profile?.full_name || 'Siswa'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/certificate"
              className="inline-flex items-center gap-1.5 bg-amber-400 text-[#0F2C59] text-xs font-bold px-3.5 py-2 rounded-lg hover:bg-amber-300 transition"
            >
              <Award className="w-4 h-4" />
              Sertifikat Saya
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="text-blue-100 hover:text-white p-2"
              title="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 mt-8 space-y-8">
        {/* Kartu Progres & Jadwal Live Zoom */}
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0F2C59]">
                Progres Belajar Anda
              </span>
              <span className="text-sm font-extrabold text-[#0F2C59]">{progressPercent}%</span>
            </div>
            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-amber-400 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-sm text-slate-600">
              Menyelesaikan <strong>{completedIds.length}</strong> dari{' '}
              <strong>{lessons.length}</strong> materi video &amp; kuis wajib.
            </p>
          </div>

          <div className="bg-gradient-to-br from-[#0F2C59] to-[#163A70] text-white rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase mb-2">
                <Video className="w-4 h-4" />
                Sesi Live Zoom Rutin
              </div>
              {schedules.length > 0 ? (
                <>
                  <p className="font-bold text-sm mb-1">{schedules[0].title}</p>
                  <p className="text-xs text-blue-100 flex items-center gap-1.5 mb-4">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(schedules[0].schedule_time).toLocaleString('id-ID', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    WIB
                  </p>
                </>
              ) : (
                <p className="text-xs text-blue-100 mb-4">
                  Jadwal sesi berikutnya segera diumumkan.
                </p>
              )}
            </div>

            {schedules.length > 0 && (
              <a
                href={schedules[0].zoom_link}
                target="_blank"
                rel="noreferrer"
                className="w-full text-center bg-amber-400 text-[#0F2C59] font-bold text-xs py-2.5 rounded-xl hover:bg-amber-300 transition"
              >
                Masuk Ruang Zoom
              </a>
            )}
          </div>
        </div>

        {/* Banner Upsell Gelar Non-Akademik (Jika baru ambil 1 jalur) */}
        {!hasGelarTrack && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Sparkles className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-amber-950 text-sm">
                  Raih Sertifikat Resmi Bergelar Non-Akademik!
                </h3>
                <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                  Saat ini Anda terdaftar pada jalur sertifikat hasil belajar. Lengkapi kurikulum Muhadatsah &amp; Nahwu Shorof untuk membuka hak klaim gelar resmi non-akademik.
                </p>
              </div>
            </div>
            <Link
              href="/#paket"
              className="shrink-0 bg-[#0F2C59] text-amber-400 text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-[#163A70] transition"
            >
              Ambil Kelas Pelengkap
            </Link>
          </div>
        )}

        {/* Daftar Kurikulum per Jalur */}
        {activeTracks.map((trackName) => {
          const trackLessons = lessons.filter((l) => l.track_id === trackName);
          return (
            <section key={trackName} className="space-y-4">
              <h2 className="text-lg font-bold text-[#0F2C59] uppercase tracking-wide border-b border-slate-200 pb-2">
                Kurikulum: {trackName === 'muhadatsah' ? 'Muhadatsah (Percakapan)' : 'Nahwu & Shorof'}
              </h2>

              <div className="space-y-3">
                {trackLessons.map((lesson, idx) => {
                  const isDone = completedIds.includes(lesson.id);
                  const prevLesson = idx > 0 ? trackLessons[idx - 1] : null;
                  const isUnlocked = idx === 0 || (prevLesson && completedIds.includes(prevLesson.id));

                  return (
                    <div
                      key={lesson.id}
                      className={`bg-white rounded-xl border p-4 flex flex-wrap items-center justify-between gap-4 transition ${
                        isUnlocked
                          ? 'border-slate-200 hover:border-[#0F2C59]'
                          : 'border-slate-100 opacity-60 bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        {isDone ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                        ) : isUnlocked ? (
                          <PlayCircle className="w-6 h-6 text-[#0F2C59] shrink-0" />
                        ) : (
                          <Lock className="w-6 h-6 text-slate-400 shrink-0" />
                        )}
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{lesson.title}</p>
                          <p className="text-xs text-slate-500">
                            Video Materi + Kuis Wajib {lesson.has_snake_ladder ? '+ Ice Breaking Ular Tangga' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {lesson.has_snake_ladder && isUnlocked && (
                          <Link
                            href={`/dashboard/game/${lesson.order_index}`}
                            className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-900 hover:bg-amber-200 text-xs font-bold px-3 py-2 rounded-lg transition"
                          >
                            <Gamepad2 className="w-3.5 h-3.5" />
                            Ular Tangga
                          </Link>
                        )}

                        {isUnlocked ? (
                          <Link
                            href={`/dashboard/learn/${lesson.id}`}
                            className="bg-[#0F2C59] hover:bg-[#163A70] text-white text-xs font-bold px-4 py-2 rounded-lg transition"
                          >
                            {isDone ? 'Ulangi Materi' : 'Mulai Belajar'}
                          </Link>
                        ) : (
                          <span className="text-xs font-semibold text-slate-400 px-3 py-1.5">
                            Terkunci
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
