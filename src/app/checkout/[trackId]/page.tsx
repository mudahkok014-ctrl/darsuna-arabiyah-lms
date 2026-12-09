'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/lib/supabase';
import {
  ArrowLeft,
  Copy,
  Check,
  Upload,
  Clock,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  MessageCircle,
  X,
  Image as ImageIcon,
} from 'lucide-react';

const BANK_INFO = {
  bankName: 'Bank Mandiri',
  accountNumber: '1710005981363',
  accountHolder: 'Ahmad Rosyidin',
};

const ADMIN_WA_NUMBER = '6288802564264';

interface ProfileRecord {
  id: string;
  full_name?: string | null;
  whatsapp?: string | null;
}

interface TrackRecord {
  id: string | number;
  title?: string | null;
  name?: string | null;
  description?: string | null;
  price?: number | string | null;
}

interface TransactionRecord {
  id: string | number;
  user_id: string;
  track_id: string | number;
  base_price: number;
  unique_code: number;
  total_amount: number;
  status: string;
  proof_url?: string | null;
}

function CheckoutContent() {
  const params = useParams();
  const router = useRouter();
  const rawTrackId = params.trackId;
  const trackId = Array.isArray(rawTrackId) ? rawTrackId[0] : (rawTrackId ?? '');

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [track, setTrack] = useState<TrackRecord | null>(null);
  const [transaction, setTransaction] = useState<TransactionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // State untuk pemilihan file sebelum dikirim
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // State Pop-up Konfirmasi
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    let isMounted = true;

    async function initCheckout() {
      if (!trackId) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const supabase = getSupabaseClient();
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();

        if (!currentUser) {
          router.push(`/login?redirect=/checkout/${trackId}`);
          return;
        }
        if (!isMounted) return;
        setUser(currentUser);

        // Ambil profil siswa
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentUser.id)
          .maybeSingle();
        if (!isMounted) return;
        setProfile((profileData as ProfileRecord | null) ?? null);

        // Ambil detail paket
        const { data: trackData, error: trackError } = await supabase
          .from('tracks')
          .select('*')
          .eq('id', trackId)
          .single();
        if (trackError && isMounted) {
          setErrorMsg(trackError.message);
        }
        if (!isMounted) return;
        setTrack((trackData as TrackRecord | null) ?? null);

        // Cek apakah siswa sudah punya transaksi untuk paket ini
        const { data: existingTx } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', currentUser.id)
          .eq('track_id', trackId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!isMounted) return;

        if (existingTx) {
          setTransaction(existingTx as TransactionRecord);
        } else if (trackData) {
          const basePrice = Number((trackData as TrackRecord).price ?? 0);
          const randomUniqueCode = Math.floor(101 + Math.random() * 898);
          const totalAmount = basePrice + randomUniqueCode;

          const { data: newTx, error: txError } = await supabase
            .from('transactions')
            .insert({
              user_id: currentUser.id,
              track_id: trackId,
              base_price: basePrice,
              unique_code: randomUniqueCode,
              total_amount: totalAmount,
              status: 'pending',
            })
            .select()
            .single();

          if (txError && isMounted) {
            setErrorMsg(txError.message);
          } else if (isMounted) {
            setTransaction((newTx as TransactionRecord | null) ?? null);
          }
        }
      } catch (err: unknown) {
        if (isMounted) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Gagal memuat halaman checkout.'
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    void initCheckout();

    return () => {
      isMounted = false;
    };
  }, [trackId, router]);

  const handleCopyNominal = () => {
    if (!transaction) return;
    navigator.clipboard.writeText(transaction.total_amount.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(BANK_INFO.accountNumber);
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
  };

  // Saat siswa memilih file screenshot (belum diupload sampai klik tombol "Saya Sudah Bayar")
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  // Saat siswa menekan tombol "Saya Sudah Bayar"
  const handleConfirmPayment = async () => {
    if (!selectedFile || !transaction || !user) {
      alert('Silakan pilih foto/screenshot bukti transfer terlebih dahulu.');
      return;
    }

    setUploading(true);
    try {
      const supabase = getSupabaseClient();
      const fileExt = selectedFile.name.split('.').pop();
      const filePath = `${user.id}-${transaction.id}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('payment-proofs')
        .upload(filePath, selectedFile);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from('payment-proofs').getPublicUrl(filePath);

      const { data: updatedTx, error: updateError } = await supabase
        .from('transactions')
        .update({ proof_url: publicUrl })
        .eq('id', transaction.id)
        .select()
        .single();

      if (updateError) throw updateError;

      setTransaction(updatedTx as TransactionRecord);
      setSelectedFile(null);
      setPreviewUrl(null);
      // Munculkan Pop-up Konfirmasi
      setShowSuccessModal(true);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan tidak terduga.';
      alert('Gagal mengirim bukti transfer: ' + message);
    } finally {
      setUploading(false);
    }
  };

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  // Link WhatsApp otomatis terisi data transaksi
  const getWhatsAppUrl = () => {
    if (!track || !transaction) return `https://wa.me/${ADMIN_WA_NUMBER}`;
    const trackTitle = track.title || track.name || 'Paket Belajar';
    const text = `Assalamu'alaikum Admin Darsuna Arabiyah, saya sudah melakukan transfer dan mengunggah bukti pembayaran:\n\n• Nama: ${
      profile?.full_name || '-'
    }\n• Paket: ${trackTitle}\n• Nominal Transfer: ${formatRupiah(
      transaction.total_amount
    )}\n\nMohon dibantu verifikasi aktivasi kelasnya. Terima kasih.`;
    return `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(text)}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Menyiapkan tagihan pembayaran...
      </div>
    );
  }

  if (!track || !transaction) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-10 text-center gap-3">
        <p className="text-slate-800 font-semibold">
          {errorMsg || 'Paket tidak ditemukan.'}
        </p>
        <Link
          href="/"
          className="text-sm font-semibold text-[#0F2C59] hover:underline"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      {/* POP-UP KONFIRMASI SETELAH KLIK "SAYA SUDAH BAYAR" */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => setShowSuccessModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h3 className="text-xl font-extrabold text-center text-slate-900 mb-2">
              Bukti Pembayaran Berhasil Terkirim!
            </h3>
            <p className="text-sm text-center text-slate-600 leading-relaxed mb-6">
              Terima kasih, <strong>{profile?.full_name}</strong>. Bukti transfer sebesar{' '}
              <strong>{formatRupiah(transaction.total_amount)}</strong> sudah masuk ke sistem kami dan{' '}
              <strong>sedang dalam proses verifikasi admin</strong>.
            </p>

            <div className="space-y-3">
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 px-4 rounded-xl transition shadow-sm text-sm"
              >
                <MessageCircle className="w-5 h-5" />
                Konfirmasi Cepat via WhatsApp Admin
              </a>

              <button
                type="button"
                onClick={() => setShowSuccessModal(false)}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 rounded-xl text-sm transition"
              >
                Tutup &amp; Pantau Status di Halaman Ini
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-[#0F2C59] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Pilih Paket Lain
        </Link>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-br from-[#0F2C59] to-[#163A70] text-white p-6">
            <span className="text-xs uppercase tracking-wider text-amber-400 font-bold">
              Konfirmasi Pendaftaran Kelas
            </span>
            <h1 className="text-xl font-bold mt-1">
              {track.title || track.name || 'Paket Belajar'}
            </h1>
            {track.description && (
              <p className="text-blue-100 text-sm mt-1">{track.description}</p>
            )}
          </div>

          <div className="p-6 space-y-6">
            {transaction.status === 'verified' ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
                <h2 className="text-lg font-bold text-emerald-950 mb-1">
                  Pembayaran Terverifikasi!
                </h2>
                <p className="text-sm text-emerald-700 mb-5">
                  Akses materi kelas Anda sudah aktif sepenuhnya.
                </p>
                <Link
                  href="/dashboard"
                  className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-xl transition"
                >
                  Mulai Belajar di Dashboard
                </Link>
              </div>
            ) : (
              <>
                {/* Rincian Nominal + Kode Unik */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
                  <p className="text-xs font-semibold text-amber-800 uppercase tracking-wider mb-1">
                    Total Transfer (Wajib Sesuai Hingga 3 Digit Terakhir)
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-3xl font-extrabold text-[#0F2C59]">
                      {formatRupiah(transaction.total_amount)}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyNominal}
                      className="inline-flex items-center gap-1.5 text-xs font-bold bg-white border border-amber-300 text-amber-900 px-3 py-2 rounded-lg hover:bg-amber-100 transition"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Salin Nominal
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-amber-800 mt-2">
                    Harga kelas {formatRupiah(transaction.base_price)} + Kode unik{' '}
                    <strong>{transaction.unique_code}</strong> untuk memudahkan verifikasi otomatis.
                  </p>
                </div>

                {/* Rekening Tujuan */}
                <div className="border border-slate-200 rounded-xl p-5 space-y-2">
                  <p className="text-xs font-semibold text-slate-500 uppercase">
                    Transfer ke Rekening Resmi
                  </p>
                  <p className="font-bold text-slate-900 text-base">{BANK_INFO.bankName}</p>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-2xl font-mono font-bold text-[#0F2C59] tracking-wide">
                      {BANK_INFO.accountNumber}
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyAccount}
                      className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-50 border border-slate-300 text-[#0F2C59] px-3 py-2 rounded-lg hover:bg-slate-100 transition"
                    >
                      {copiedAccount ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Salin No. Rekening
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-slate-600">a.n. {BANK_INFO.accountHolder}</p>
                </div>

                {/* Bagian Upload & Tombol "Saya Sudah Bayar" */}
                <div className="border-t border-slate-100 pt-5 space-y-4">
                  <h3 className="font-bold text-slate-900 text-sm">
                    Konfirmasi &amp; Bukti Transfer
                  </h3>

                  {transaction.proof_url && !selectedFile ? (
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 space-y-4">
                      <div className="flex items-start gap-3">
                        <Clock className="w-5 h-5 text-blue-800 shrink-0 mt-0.5" />
                        <div className="text-sm">
                          <p className="font-bold text-blue-950">
                            Status: Pembayaran Sedang Diverifikasi
                          </p>
                          <p className="text-blue-800 mt-1 leading-relaxed">
                            Bukti transfer Anda sudah masuk ke sistem. Jika ingin aktivasi lebih cepat, silakan konfirmasi ke WhatsApp Admin.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <a
                          href={getWhatsAppUrl()}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition"
                        >
                          <MessageCircle className="w-4 h-4" />
                          Konfirmasi via WhatsApp
                        </a>

                        <a
                          href={transaction.proof_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 bg-white border border-blue-200 text-blue-900 text-xs font-semibold px-3.5 py-2.5 rounded-xl hover:bg-blue-100 transition"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          Lihat Bukti Terkirim
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <label className="border-2 border-dashed border-slate-300 hover:border-[#0F2C59] rounded-xl p-5 flex flex-col items-center justify-center cursor-pointer transition bg-slate-50">
                        {previewUrl ? (
                          <div className="text-center space-y-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={previewUrl}
                              alt="Pratinjau bukti transfer"
                              className="max-h-48 mx-auto rounded-lg border border-slate-200 shadow-sm"
                            />
                            <p className="text-xs font-semibold text-[#0F2C59]">
                              Klik area ini jika ingin mengganti foto bukti transfer
                            </p>
                          </div>
                        ) : (
                          <>
                            <Upload className="w-7 h-7 text-[#0F2C59] mb-2" />
                            <span className="text-sm font-bold text-slate-800">
                              1. Pilih Foto / Screenshot Bukti Transfer
                            </span>
                            <span className="text-xs text-slate-500 mt-1">
                              Format JPG, PNG, atau WebP
                            </span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploading}
                          onChange={handleFileSelect}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={handleConfirmPayment}
                        disabled={!selectedFile || uploading}
                        className="w-full bg-[#0F2C59] hover:bg-[#163A70] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold py-3.5 px-5 rounded-xl transition flex items-center justify-center gap-2 shadow-sm"
                      >
                        {uploading ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Mengirim Bukti Pembayaran...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-5 h-5 text-amber-400" />
                            2. Saya Sudah Bayar &amp; Kirim Bukti
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500 pt-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Setelah diverifikasi, seluruh materi video, kuis, dan jadwal Live Zoom langsung terbuka di dashboard Anda.
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-500">
          Menyiapkan tagihan pembayaran...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
