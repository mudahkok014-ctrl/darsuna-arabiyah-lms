'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getSupabaseClient } from '@/lib/supabase';
import ArabicText from '@/components/ArabicText';
import { ArrowLeft, CheckCircle2, FileText, Award } from 'lucide-react';

interface LessonDetailRecord {
  id: number;
  title: string;
  video_url: string;
  pdf_summary_url?: string | null;
}

interface QuizRecord {
  id: number;
  lesson_id: number;
  quiz_type: string;
  question_arabic?: string | null;
  question_text: string;
  options: string[];
  correct_index: number;
}

function LessonPlayerContent() {
  const params = useParams();
  const router = useRouter();
  const rawLessonId = Array.isArray(params.lessonId)
    ? params.lessonId[0]
    : params.lessonId;
  const lessonId = Number(rawLessonId);

  const [lesson, setLesson] = useState<LessonDetailRecord | null>(null);
  const [quizzes, setQuizzes] = useState<QuizRecord[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadLesson() {
      if (Number.isNaN(lessonId)) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const supabase = getSupabaseClient();
        const { data: lessonData } = await supabase
          .from('lessons')
          .select('*')
          .eq('id', lessonId)
          .maybeSingle();

        if (!isMounted) return;
        setLesson((lessonData as LessonDetailRecord | null) ?? null);

        const { data: quizData } = await supabase
          .from('quizzes')
          .select('*')
          .eq('lesson_id', lessonId)
          .eq('quiz_type', 'lesson_quiz');

        if (isMounted && quizData) {
          setQuizzes(quizData as QuizRecord[]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    void loadLesson();

    return () => {
      isMounted = false;
    };
  }, [lessonId]);

  const handleCompleteLesson = async (finalScore: number) => {
    const supabase = getSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('user_progress').upsert(
      {
        user_id: user.id,
        lesson_id: lessonId,
        is_completed: true,
        quiz_score: finalScore,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,lesson_id' }
    );

    if (error) {
      alert('Gagal menyimpan progres belajar: ' + error.message);
    }
  };

  const handleSubmitQuiz = async () => {
    setSaving(true);
    try {
      if (quizzes.length === 0) {
        await handleCompleteLesson(100);
        router.push('/dashboard');
        return;
      }

      let correctCount = 0;
      quizzes.forEach((q) => {
        if (answers[q.id] === q.correct_index) correctCount++;
      });

      const calculatedScore = Math.round((correctCount / quizzes.length) * 100);
      setScore(calculatedScore);
      setSubmitted(true);

      if (calculatedScore >= 80) {
        await handleCompleteLesson(calculatedScore);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-10 text-center text-slate-500">Memuat materi...</div>;
  if (!lesson) return <div className="p-10 text-center">Materi tidak ditemukan.</div>;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-blue-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Daftar Kurikulum
        </Link>

        {/* Pemutar Video */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="aspect-video bg-black">
            <iframe
              src={lesson.video_url}
              title={lesson.title}
              className="w-full h-full"
              allowFullScreen
            />
          </div>
          <div className="p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-slate-900">{lesson.title}</h1>
              <p className="text-sm text-slate-500 mt-1">
                Simak video hingga selesai lalu kerjakan kuis di bawah untuk membuka bab berikutnya.
              </p>
            </div>
            {lesson.pdf_summary_url && (
              <a
                href={lesson.pdf_summary_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-4 py-2.5 rounded-xl"
              >
                <FileText className="w-4 h-4 text-blue-900" />
                Unduh Rangkuman PDF
              </a>
            )}
          </div>
        </div>

        {/* Bagian Kuis Wajib */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-blue-950 mb-1">
            Kuis Pemahaman Materi (Syarat Lulus Minimal 80)
          </h2>
          <p className="text-xs text-slate-500 mb-6">
            Jawab pertanyaan berikut untuk mencatat progres kelulusan bab ini.
          </p>

          {quizzes.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm text-slate-600 mb-4">
                Materi ini tidak memiliki soal kuis. Klik tombol di bawah untuk menandai selesai.
              </p>
              <button
                type="button"
                disabled={saving}
                onClick={handleSubmitQuiz}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold px-6 py-3 rounded-xl text-sm"
              >
                Tandai Materi Selesai &amp; Lanjut
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {quizzes.map((q, index) => (
                <div key={q.id} className="p-5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs font-bold text-blue-900 mb-2">Soal {index + 1}</p>
                  {q.question_arabic && (
                    <div className="bg-white p-4 rounded-xl border border-slate-100 mb-3">
                      <ArabicText size="lg">{q.question_arabic}</ArabicText>
                    </div>
                  )}
                  <p className="font-semibold text-slate-800 text-sm mb-3">{q.question_text}</p>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {(Array.isArray(q.options) ? q.options : []).map((opt, optIdx) => (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => {
                          setSubmitted(false);
                          setAnswers({ ...answers, [q.id]: optIdx });
                        }}
                        className={`text-left p-3 rounded-xl border text-sm transition ${
                          answers[q.id] === optIdx
                            ? 'bg-blue-900 text-white border-blue-900 font-semibold'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {submitted && (
                <div
                  className={`p-5 rounded-xl border ${
                    score >= 80
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-base mb-1">
                    {score >= 80 ? <Award className="w-5 h-5" /> : null}
                    Nilai Anda: {score} / 100
                  </div>
                  <p className="text-sm">
                    {score >= 80
                      ? 'Mumtaz! Anda lulus materi ini dan bab berikutnya telah terbuka.'
                      : 'Nilai belum mencapai 80. Silakan pelajari kembali videonya lalu coba jawab ulang.'}
                  </p>
                  {score >= 80 && (
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center gap-2 mt-4 bg-emerald-600 text-white font-bold text-xs px-5 py-2.5 rounded-xl"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Lanjut ke Materi Berikutnya
                    </Link>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={handleSubmitQuiz}
                className="w-full bg-blue-900 hover:bg-blue-800 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl transition"
              >
                Periksa Jawaban Kuis
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LessonPlayerPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-slate-500">Memuat materi...</div>
      }
    >
      <LessonPlayerContent />
    </Suspense>
  );
}
