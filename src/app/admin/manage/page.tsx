'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { getSupabaseClient } from '@/lib/supabase';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Pencil,
  PlusCircle,
  Save,
  Tag,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';

interface TrackEditRow {
  id: string | number;
  title: string;
  description: string;
  price: string;
  sortOrder: number;
}

interface CertificateRequestRow {
  id: number | string;
  full_name_confirmed: string;
  birth_info?: string | null;
  status: string;
  profiles?: {
    whatsapp?: string | null;
  } | null;
}

interface LiveScheduleRow {
  id: number | string;
  title: string;
  track_id: string;
  schedule_time: string;
  zoom_link: string;
}

interface LiveScheduleFormInput {
  title: string;
  track_id: string;
  schedule_time: string;
  zoom_link: string;
}

function toDateTimeLocalInput(isoValue: string): string {
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromDateTimeLocalInput(localValue: string): string | null {
  const date = new Date(localValue);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function formatTrackBadge(trackId: string): string {
  if (trackId === 'muhadatsah') return 'Muhadatsah';
  if (trackId === 'nahwu-shorof') return 'Nahwu & Shorof';
  return 'Semua Kelas (all)';
}

async function queryLiveSchedules(): Promise<{
  rows: LiveScheduleRow[];
  errorMessage: string;
}> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('live_schedules')
    .select('*')
    .order('schedule_time', { ascending: true });

  if (error) {
    return { rows: [], errorMessage: error.message };
  }

  const rows = ((data as Array<Record<string, unknown>> | null) ?? []).map(
    (row) => ({
      id: row.id as number | string,
      title: String(row.title ?? ''),
      track_id: String(row.track_id ?? 'all'),
      schedule_time: String(row.schedule_time ?? ''),
      zoom_link: String(row.zoom_link ?? ''),
    })
  );

  return { rows, errorMessage: '' };
}

async function insertLiveSchedule(
  input: LiveScheduleFormInput
): Promise<string | null> {
  const isoTime = fromDateTimeLocalInput(input.schedule_time);
  if (!isoTime) {
    return 'Waktu pelaksanaan tidak valid.';
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.from('live_schedules').insert({
    title: input.title.trim(),
    track_id: input.track_id,
    schedule_time: isoTime,
    zoom_link: input.zoom_link.trim(),
  });

  return error ? error.message : null;
}

async function updateLiveSchedule(
  id: number | string,
  input: LiveScheduleFormInput
): Promise<string | null> {
  const isoTime = fromDateTimeLocalInput(input.schedule_time);
  if (!isoTime) {
    return 'Waktu pelaksanaan tidak valid.';
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('live_schedules')
    .update({
      title: input.title.trim(),
      track_id: input.track_id,
      schedule_time: isoTime,
      zoom_link: input.zoom_link.trim(),
    })
    .eq('id', id)
    .select();

  if (error) return error.message;
  if (!data || data.length === 0) {
    return 'Jadwal tidak tersimpan (0 baris diperbarui). Periksa policy RLS UPDATE pada tabel live_schedules.';
  }
  return null;
}

async function deleteLiveSchedule(id: number | string): Promise<string | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('live_schedules')
    .delete()
    .eq('id', id)
    .select();

  if (error) return error.message;
  if (!data || data.length === 0) {
    return 'Jadwal tidak terhapus (0 baris dihapus). Periksa policy RLS DELETE pada tabel live_schedules.';
  }
  return null;
}

async function queryTracks(): Promise<{
  rows: TrackEditRow[];
  errorMessage: string;
}> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('tracks').select('*');

  if (error) {
    return { rows: [], errorMessage: error.message };
  }

  const rows = ((data as Array<Record<string, unknown>> | null) ?? []).map(
    (row) => ({
      id: row.id as string | number,
      title: String(row.title ?? row.name ?? ''),
      description: String(row.description ?? row.summary ?? ''),
      price: row.price !== null && row.price !== undefined ? String(row.price) : '0',
      sortOrder:
        typeof row.sort_order === 'number'
          ? row.sort_order
          : typeof row.order_index === 'number'
            ? row.order_index
            : Number.MAX_SAFE_INTEGER,
    })
  );

  rows.sort((a, b) => a.sortOrder - b.sortOrder);
  return { rows, errorMessage: '' };
}

async function updateTrackInSupabase(
  track: TrackEditRow
): Promise<string | null> {
  const numericPrice = Number(track.price);
  if (Number.isNaN(numericPrice) || numericPrice < 0) {
    return 'Harga harus berupa angka yang valid (minimal 0).';
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('tracks')
    .update({
      title: track.title.trim(),
      description: track.description.trim(),
      price: numericPrice,
    })
    .eq('id', track.id)
    .select();

  if (error) {
    return error.message;
  }

  if (!data || data.length === 0) {
    return 'Perubahan tidak tersimpan (0 baris diperbarui). Periksa policy RLS UPDATE pada tabel tracks.';
  }

  return null;
}

function formatRupiahPreview(value: string): string {
  const numeric = Number(value);
  if (value.trim() === '' || Number.isNaN(numeric)) return '-';
  if (numeric === 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(numeric);
}

async function queryCertificates(): Promise<CertificateRequestRow[]> {
  const supabase = getSupabaseClient();
  const { data } = await supabase
    .from('certificates')
    .select('*, profiles(whatsapp)')
    .order('id', { ascending: false });

  return (data as CertificateRequestRow[] | null) ?? [];
}

async function uploadMitraCertificatePdf(
  certId: number | string,
  file: File
): Promise<string | null> {
  const supabase = getSupabaseClient();
  const filePath = `gelar-${certId}-${Date.now()}.pdf`;
  const { error: upErr } = await supabase.storage
    .from('certificates')
    .upload(filePath, file);

  if (upErr) {
    return 'Gagal unggah PDF: ' + upErr.message;
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from('certificates').getPublicUrl(filePath);

  const { error: updateErr } = await supabase
    .from('certificates')
    .update({
      status: 'issued',
      certificate_file_url: publicUrl,
      issued_at: new Date().toISOString(),
    })
    .eq('id', certId);

  if (updateErr) {
    return 'Gagal memperbarui status sertifikat: ' + updateErr.message;
  }

  return null;
}

export default function AdminManagePage() {
  const [tracks, setTracks] = useState<TrackEditRow[]>([]);
  const [tracksLoading, setTracksLoading] = useState(true);
  const [tracksError, setTracksError] = useState('');
  const [savingTrackId, setSavingTrackId] = useState<string | number | null>(null);
  const [savedTrackId, setSavedTrackId] = useState<string | number | null>(null);

  const [certRequests, setCertRequests] = useState<CertificateRequestRow[]>([]);
  const [uploadingId, setUploadingId] = useState<number | string | null>(null);

  // State Pengaturan Jadwal Live Zoom
  const [schedules, setSchedules] = useState<LiveScheduleRow[]>([]);
  const [schedulesLoading, setSchedulesLoading] = useState(true);
  const [schedulesError, setSchedulesError] = useState('');
  const [newZoomTitle, setNewZoomTitle] = useState('');
  const [newZoomTrack, setNewZoomTrack] = useState('all');
  const [newZoomTime, setNewZoomTime] = useState('');
  const [newZoomLink, setNewZoomLink] = useState('');
  const [savingNewZoom, setSavingNewZoom] = useState(false);

  const [editingScheduleId, setEditingScheduleId] = useState<
    number | string | null
  >(null);
  const [editZoomTitle, setEditZoomTitle] = useState('');
  const [editZoomTrack, setEditZoomTrack] = useState('all');
  const [editZoomTime, setEditZoomTime] = useState('');
  const [editZoomLink, setEditZoomLink] = useState('');
  const [updatingScheduleId, setUpdatingScheduleId] = useState<
    number | string | null
  >(null);
  const [deletingScheduleId, setDeletingScheduleId] = useState<
    number | string | null
  >(null);

  // State Form Tambah Materi Video
  const [trackId, setTrackId] = useState('muhadatsah');
  const [orderIndex, setOrderIndex] = useState(6);
  const [title, setTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [hasSnakeLadder, setHasSnakeLadder] = useState(false);
  const [savingLesson, setSavingLesson] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadInitial() {
      try {
        const [trackRes, certRows, scheduleRes] = await Promise.all([
          queryTracks(),
          queryCertificates(),
          queryLiveSchedules(),
        ]);
        if (isMounted) {
          setTracks(trackRes.rows);
          setTracksError(trackRes.errorMessage);
          setCertRequests(certRows);
          setSchedules(scheduleRes.rows);
          setSchedulesError(scheduleRes.errorMessage);
        }
      } catch (err: unknown) {
        if (isMounted) {
          setTracksError(
            err instanceof Error ? err.message : 'Gagal memuat data paket.'
          );
        }
      } finally {
        if (isMounted) {
          setTracksLoading(false);
          setSchedulesLoading(false);
        }
      }
    }

    void loadInitial();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleTrackFieldChange = (
    id: string | number,
    field: 'title' | 'description' | 'price',
    value: string
  ) => {
    setSavedTrackId(null);
    setTracks((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };

  const handleSaveTrack = async (track: TrackEditRow) => {
    setSavingTrackId(track.id);
    setSavedTrackId(null);
    setTracksError('');

    try {
      const errMsg = await updateTrackInSupabase(track);
      if (errMsg) {
        setTracksError(errMsg);
        alert('Gagal menyimpan paket: ' + errMsg);
        return;
      }

      const refreshed = await queryTracks();
      if (!refreshed.errorMessage) {
        setTracks(refreshed.rows);
      }
      setSavedTrackId(track.id);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan tidak terduga.';
      setTracksError(message);
      alert('Gagal menyimpan paket: ' + message);
    } finally {
      setSavingTrackId(null);
    }
  };

  const refreshCertificates = async () => {
    const rows = await queryCertificates();
    setCertRequests(rows);
  };

  const handleUploadMitraPdf = async (certId: number | string, file?: File) => {
    if (!file) return;
    setUploadingId(certId);

    try {
      const errMsg = await uploadMitraCertificatePdf(certId, file);
      if (errMsg) {
        alert(errMsg);
        return;
      }

      await refreshCertificates();
      alert('Sertifikat mitra berhasil diunggah dan langsung tersedia di akun siswa!');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan tidak terduga.';
      alert('Gagal unggah PDF: ' + message);
    } finally {
      setUploadingId(null);
    }
  };

  const handleAddLesson = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingLesson(true);

    try {
      const supabase = getSupabaseClient();

      // Ubah link YouTube biasa menjadi format embed otomatis
      let cleanVideoUrl = videoUrl.trim();
      if (cleanVideoUrl.includes('watch?v=')) {
        const vidId = cleanVideoUrl.split('watch?v=')[1].split('&')[0];
        cleanVideoUrl = `https://www.youtube.com/embed/${vidId}`;
      } else if (cleanVideoUrl.includes('youtu.be/')) {
        const vidId = cleanVideoUrl.split('youtu.be/')[1].split('?')[0];
        cleanVideoUrl = `https://www.youtube.com/embed/${vidId}`;
      }

      const { error } = await supabase.from('lessons').insert({
        track_id: trackId,
        order_index: Number(orderIndex),
        title,
        video_url: cleanVideoUrl,
        has_snake_ladder: hasSnakeLadder,
      });

      if (error) {
        alert('Gagal menyimpan materi: ' + error.message);
      } else {
        alert('Materi baru berhasil ditambahkan!');
        setTitle('');
        setVideoUrl('');
        setOrderIndex((prev) => prev + 1);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan tidak terduga.';
      alert('Gagal menyimpan materi: ' + message);
    } finally {
      setSavingLesson(false);
    }
  };

  const handleAddSchedule = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingNewZoom(true);
    setSchedulesError('');

    try {
      const errMsg = await insertLiveSchedule({
        title: newZoomTitle,
        track_id: newZoomTrack,
        schedule_time: newZoomTime,
        zoom_link: newZoomLink,
      });

      if (errMsg) {
        setSchedulesError(errMsg);
        alert('Gagal menambahkan jadwal Zoom: ' + errMsg);
        return;
      }

      const refreshed = await queryLiveSchedules();
      if (refreshed.errorMessage) {
        setSchedulesError(refreshed.errorMessage);
      } else {
        setSchedules(refreshed.rows);
      }
      setNewZoomTitle('');
      setNewZoomTrack('all');
      setNewZoomTime('');
      setNewZoomLink('');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan tidak terduga.';
      setSchedulesError(message);
      alert('Gagal menambahkan jadwal Zoom: ' + message);
    } finally {
      setSavingNewZoom(false);
    }
  };

  const handleStartEditSchedule = (schedule: LiveScheduleRow) => {
    setEditingScheduleId(schedule.id);
    setEditZoomTitle(schedule.title);
    setEditZoomTrack(schedule.track_id || 'all');
    setEditZoomTime(toDateTimeLocalInput(schedule.schedule_time));
    setEditZoomLink(schedule.zoom_link);
    setSchedulesError('');
  };

  const handleCancelEditSchedule = () => {
    setEditingScheduleId(null);
  };

  const handleUpdateSchedule = async (id: number | string) => {
    setUpdatingScheduleId(id);
    setSchedulesError('');

    try {
      const errMsg = await updateLiveSchedule(id, {
        title: editZoomTitle,
        track_id: editZoomTrack,
        schedule_time: editZoomTime,
        zoom_link: editZoomLink,
      });

      if (errMsg) {
        setSchedulesError(errMsg);
        alert('Gagal memperbarui jadwal Zoom: ' + errMsg);
        return;
      }

      const refreshed = await queryLiveSchedules();
      if (!refreshed.errorMessage) {
        setSchedules(refreshed.rows);
      }
      setEditingScheduleId(null);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan tidak terduga.';
      setSchedulesError(message);
      alert('Gagal memperbarui jadwal Zoom: ' + message);
    } finally {
      setUpdatingScheduleId(null);
    }
  };

  const handleDeleteSchedule = async (schedule: LiveScheduleRow) => {
    if (!confirm(`Hapus jadwal "${schedule.title}"?`)) return;
    setDeletingScheduleId(schedule.id);
    setSchedulesError('');

    try {
      const errMsg = await deleteLiveSchedule(schedule.id);
      if (errMsg) {
        setSchedulesError(errMsg);
        alert('Gagal menghapus jadwal Zoom: ' + errMsg);
        return;
      }

      setSchedules((prev) => prev.filter((item) => item.id !== schedule.id));
      if (editingScheduleId === schedule.id) {
        setEditingScheduleId(null);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan tidak terduga.';
      setSchedulesError(message);
      alert('Gagal menghapus jadwal Zoom: ' + message);
    } finally {
      setDeletingScheduleId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0F2C59]"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Verifikasi Pembayaran
          </Link>
        </div>

        {/* SECTION 1: PENGATURAN HARGA & PAKET PROGRAM */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <Tag className="w-5 h-5 text-[#0F2C59]" />
            <h2 className="text-lg font-bold text-[#0F2C59]">
              Pengaturan Harga &amp; Paket Program
            </h2>
          </div>
          <p className="text-xs text-slate-500 mb-5">
            Ubah judul, deskripsi, atau harga (termasuk harga promo) untuk setiap paket pada tabel <code className="font-mono">tracks</code> Supabase.
          </p>

          {tracksError && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
              <span>{tracksError}</span>
            </div>
          )}

          {tracksLoading ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Memuat daftar paket program...
            </div>
          ) : tracks.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Belum ada data paket pada tabel <code className="font-mono">tracks</code>.
            </div>
          ) : (
            <div className="space-y-4">
              {tracks.map((track) => {
                const isSaving = savingTrackId === track.id;
                const isSaved = savedTrackId === track.id;

                return (
                  <div
                    key={String(track.id)}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        ID Paket: {String(track.id)}
                      </span>
                      {isSaved && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" />
                          Perubahan tersimpan
                        </span>
                      )}
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Nama / Judul Paket
                        </label>
                        <input
                          type="text"
                          value={track.title}
                          onChange={(e) =>
                            handleTrackFieldChange(track.id, 'title', e.target.value)
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-[#0F2C59] focus:border-[#0F2C59] outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Harga (IDR)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={track.price}
                          onChange={(e) =>
                            handleTrackFieldChange(track.id, 'price', e.target.value)
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-[#0F2C59] focus:border-[#0F2C59] outline-none"
                        />
                        <p className="mt-1 text-[11px] font-semibold text-[#0F2C59]">
                          Tampil: {formatRupiahPreview(track.price)}
                        </p>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Deskripsi Paket
                        </label>
                        <textarea
                          rows={2}
                          value={track.description}
                          onChange={(e) =>
                            handleTrackFieldChange(
                              track.id,
                              'description',
                              e.target.value
                            )
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-[#0F2C59] focus:border-[#0F2C59] outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveTrack(track)}
                        className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163A70] disabled:opacity-60 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition"
                      >
                        {isSaving ? (
                          <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                        ) : (
                          <Save className="h-4 w-4 text-amber-400" />
                        )}
                        {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* SECTION 2: ANTREAN SERTIFIKAT BERGELAR MITRA */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Antrean Pengajuan Sertifikat Gelar Non-Akademik (Lembaga Mitra)
            </h2>
          </div>

          {certRequests.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada pengajuan sertifikat gelar.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b text-xs uppercase text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Nama Lengkap (Cetak Mitra)</th>
                    <th className="py-3 px-4">TTL &amp; WhatsApp</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Upload PDF Sertifikat Mitra</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {certRequests.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {c.full_name_confirmed}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {c.birth_info} • WA: {c.profiles?.whatsapp || '-'}
                      </td>
                      <td className="py-3.5 px-4">
                        {c.status === 'issued' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-xs">
                            <CheckCircle2 className="w-4 h-4" /> Terbit
                          </span>
                        ) : (
                          <span className="text-amber-700 font-bold text-xs">
                            Menunggu Mitra
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <label className="inline-flex items-center gap-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold px-3.5 py-2 rounded-lg cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingId === c.id ? 'Mengunggah...' : 'Upload PDF Mitra'}
                          <input
                            type="file"
                            accept="application/pdf"
                            className="hidden"
                            onChange={(e) => handleUploadMitraPdf(c.id, e.target.files?.[0])}
                          />
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* SECTION 2: FORM TAMBAH VIDEO MATERI BARU */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <PlusCircle className="w-5 h-5 text-blue-900" />
            <h2 className="text-lg font-bold text-slate-900">
              Tambah Materi Video Baru (Muhadatsah / Nahwu Shorof)
            </h2>
          </div>

          <form onSubmit={handleAddLesson} className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Jalur Kurikulum</label>
              <select
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="muhadatsah">Muhadatsah (Percakapan)</option>
                <option value="nahwu-shorof">Nahwu &amp; Shorof</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Urutan Bab Ke-</label>
              <input
                type="number"
                required
                min={1}
                value={orderIndex}
                onChange={(e) => setOrderIndex(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Judul Materi Bab</label>
              <input
                type="text"
                required
                placeholder="Contoh: Bab 6: Percakapan di Pasar (Fis-Suuq)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Link Video YouTube Unlisted
              </label>
              <input
                type="url"
                required
                placeholder="Tempel link YouTube di sini (contoh: https://youtu.be/...)"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-2">
              <input
                id="snakeCheck"
                type="checkbox"
                checked={hasSnakeLadder}
                onChange={(e) => setHasSnakeLadder(e.target.checked)}
                className="w-4 h-4"
              />
              <label htmlFor="snakeCheck" className="text-xs font-semibold text-slate-700">
                Aktifkan Ice Breaking Ular Tangga di akhir bab ini (disarankan tiap kelipatan 5 bab)
              </label>
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={savingLesson}
                className="bg-[#0F2C59] hover:bg-[#163A70] disabled:opacity-60 text-white font-bold text-sm px-6 py-3 rounded-xl transition"
              >
                {savingLesson ? 'Menyimpan...' : 'Simpan Materi ke Kurikulum'}
              </button>
            </div>
          </form>
        </section>

        {/* SECTION 4: PENGATURAN JADWAL LIVE ZOOM */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Video className="w-5 h-5 text-[#0F2C59]" />
              <h2 className="text-lg font-bold text-[#0F2C59]">
                Pengaturan Jadwal Live Zoom
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Kelola jadwal sesi tatap muka online pada tabel{' '}
              <code className="font-mono">live_schedules</code> Supabase yang
              tampil di dashboard siswa.
            </p>
          </div>

          {schedulesError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
              <span>{schedulesError}</span>
            </div>
          )}

          {/* Form Tambah Jadwal Baru */}
          <form
            onSubmit={handleAddSchedule}
            className="grid sm:grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
          >
            <div className="sm:col-span-2">
              <h3 className="text-sm font-bold text-slate-800">
                Tambah Jadwal Sesi Baru
              </h3>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Judul Sesi
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Praktik Muhadatsah Pekan Ini"
                value={newZoomTitle}
                onChange={(e) => setNewZoomTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-[#0F2C59] focus:border-[#0F2C59] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Pilihan Kelas
              </label>
              <select
                value={newZoomTrack}
                onChange={(e) => setNewZoomTrack(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-[#0F2C59] focus:border-[#0F2C59] outline-none"
              >
                <option value="all">Semua Kelas (all)</option>
                <option value="muhadatsah">Muhadatsah (muhadatsah)</option>
                <option value="nahwu-shorof">Nahwu &amp; Shorof (nahwu-shorof)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Waktu Pelaksanaan
              </label>
              <input
                type="datetime-local"
                required
                value={newZoomTime}
                onChange={(e) => setNewZoomTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-[#0F2C59] focus:border-[#0F2C59] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Link Meeting Zoom
              </label>
              <input
                type="url"
                required
                placeholder="https://zoom.us/j/..."
                value={newZoomLink}
                onChange={(e) => setNewZoomLink(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-[#0F2C59] focus:border-[#0F2C59] outline-none"
              />
            </div>

            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={savingNewZoom}
                className="inline-flex items-center gap-2 bg-[#0F2C59] hover:bg-[#163A70] disabled:opacity-60 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition"
              >
                {savingNewZoom ? (
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                ) : (
                  <PlusCircle className="w-4 h-4 text-amber-400" />
                )}
                {savingNewZoom ? 'Menyimpan...' : 'Tambah Jadwal Zoom'}
              </button>
            </div>
          </form>

          {/* Daftar Jadwal Live Zoom Tersimpan */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800">
              Daftar Jadwal Live Zoom Tersimpan
            </h3>

            {schedulesLoading ? (
              <div className="py-6 text-center text-sm text-slate-500">
                Memuat jadwal Live Zoom...
              </div>
            ) : schedules.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                Belum ada jadwal Live Zoom yang tersimpan.
              </div>
            ) : (
              <div className="space-y-3">
                {schedules.map((schedule) => {
                  const isEditing = editingScheduleId === schedule.id;
                  const isUpdating = updatingScheduleId === schedule.id;
                  const isDeleting = deletingScheduleId === schedule.id;

                  return (
                    <div
                      key={String(schedule.id)}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                      {isEditing ? (
                        <div className="grid sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Judul Sesi
                            </label>
                            <input
                              type="text"
                              value={editZoomTitle}
                              onChange={(e) => setEditZoomTitle(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#0F2C59] focus:border-[#0F2C59] outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Pilihan Kelas
                            </label>
                            <select
                              value={editZoomTrack}
                              onChange={(e) => setEditZoomTrack(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-[#0F2C59] focus:border-[#0F2C59] outline-none"
                            >
                              <option value="all">Semua Kelas (all)</option>
                              <option value="muhadatsah">
                                Muhadatsah (muhadatsah)
                              </option>
                              <option value="nahwu-shorof">
                                Nahwu &amp; Shorof (nahwu-shorof)
                              </option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Waktu Pelaksanaan
                            </label>
                            <input
                              type="datetime-local"
                              value={editZoomTime}
                              onChange={(e) => setEditZoomTime(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#0F2C59] focus:border-[#0F2C59] outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Link Meeting Zoom
                            </label>
                            <input
                              type="url"
                              value={editZoomLink}
                              onChange={(e) => setEditZoomLink(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#0F2C59] focus:border-[#0F2C59] outline-none"
                            />
                          </div>

                          <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={handleCancelEditSchedule}
                              disabled={isUpdating}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateSchedule(schedule.id)}
                              disabled={isUpdating}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2C59] hover:bg-[#163A70] disabled:opacity-60 px-4 py-2 text-xs font-bold text-white"
                            >
                              {isUpdating ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                              ) : (
                                <Save className="w-3.5 h-3.5 text-amber-400" />
                              )}
                              {isUpdating ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0F2C59]">
                                {formatTrackBadge(schedule.track_id)}
                              </span>
                              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                                <Calendar className="w-3.5 h-3.5 text-[#0F2C59]" />
                                {schedule.schedule_time
                                  ? new Date(
                                      schedule.schedule_time
                                    ).toLocaleString('id-ID', {
                                      dateStyle: 'medium',
                                      timeStyle: 'short',
                                    }) + ' WIB'
                                  : '-'}
                              </span>
                            </div>

                            <p className="font-bold text-slate-900 text-sm">
                              {schedule.title}
                            </p>

                            <a
                              href={schedule.zoom_link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#163A70] hover:underline break-all"
                            >
                              {schedule.zoom_link}
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleStartEditSchedule(schedule)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil className="w-3.5 h-3.5 text-[#0F2C59]" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => handleDeleteSchedule(schedule)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                            >
                              {isDeleting ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                              {isDeleting ? 'Menghapus...' : 'Hapus'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
