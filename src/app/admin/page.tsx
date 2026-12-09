'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { getSupabaseClient } from '@/lib/supabase';
import {
  AlertCircle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  RefreshCw,
  Users,
  Clock,
} from 'lucide-react';

interface TransactionProfile {
  full_name?: string | null;
  whatsapp?: string | null;
}

interface TransactionTrack {
  title?: string | null;
  name?: string | null;
}

interface AdminTransactionRow {
  id: string | number;
  user_id: string;
  track_id: string | number;
  base_price: number;
  unique_code: number;
  total_amount: number;
  status: string;
  proof_url?: string | null;
  created_at?: string | null;
  profiles?: TransactionProfile | null;
  tracks?: TransactionTrack | null;
}

async function queryTransactions(): Promise<{
  rows: AdminTransactionRow[];
  errorMessage: string;
}> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('transactions')
      .select(
        `
        *,
        profiles (full_name, whatsapp),
        tracks (title)
      `
      )
      .order('created_at', { ascending: false });

    if (error) {
      return { rows: [], errorMessage: error.message };
    }

    return {
      rows: (data as AdminTransactionRow[] | null) ?? [],
      errorMessage: '',
    };
  } catch (err: unknown) {
    return {
      rows: [],
      errorMessage:
        err instanceof Error ? err.message : 'Gagal memuat data transaksi.',
    };
  }
}

export default function AdminPaymentDashboard() {
  const [transactions, setTransactions] = useState<AdminTransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const applyResult = useCallback(
    (result: { rows: AdminTransactionRow[]; errorMessage: string }) => {
      setErrorMsg(result.errorMessage);
      if (!result.errorMessage) {
        setTransactions(result.rows);
      }
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    let isMounted = true;

    async function loadInitial() {
      const result = await queryTransactions();
      if (isMounted) {
        applyResult(result);
      }
    }

    void loadInitial();

    return () => {
      isMounted = false;
    };
  }, [applyResult]);

  const handleRefresh = async () => {
    setLoading(true);
    const result = await queryTransactions();
    applyResult(result);
  };

  const handleUpdateStatus = async (
    txId: string | number,
    newStatus: 'verified' | 'rejected'
  ) => {
    const confirmMsg =
      newStatus === 'verified'
        ? 'Konfirmasi pembayaran ini dan aktifkan akses kelas siswa?'
        : 'Tolak transaksi ini?';

    if (!confirm(confirmMsg)) return;

    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('transactions')
        .update({ status: newStatus })
        .eq('id', txId);

      if (error) {
        alert('Gagal memperbarui status: ' + error.message);
      } else {
        await handleRefresh();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan tidak terduga.';
      alert('Gagal memperbarui status: ' + message);
    }
  };

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Admin Panel — Verifikasi Pembayaran Darsuna Arabiyah
            </h1>
            <p className="text-sm text-slate-600">
              Cek mutasi rekening sesuai 3 digit kode unik, lalu klik Terima untuk membuka akses kelas siswa.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-2 bg-white border border-slate-300 px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-50"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh Data
            </button>
            <Link
              href="/admin/manage"
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 rounded-xl text-sm font-semibold"
            >
              Kelola Materi &amp; Sertifikat
            </Link>
            <Link
              href="/"
              className="bg-blue-900 text-white px-4 py-2 rounded-xl text-sm font-semibold"
            >
              Lihat Web Utama
            </Link>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold">Gagal memuat transaksi</p>
              <p>{errorMsg}</p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-500">Memuat data transaksi...</div>
          ) : transactions.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              Belum ada pendaftar yang masuk.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-xs">
                  <tr>
                    <th className="py-3.5 px-4">Siswa &amp; WhatsApp</th>
                    <th className="py-3.5 px-4">Paket Kelas</th>
                    <th className="py-3.5 px-4">Nominal + Kode Unik</th>
                    <th className="py-3.5 px-4">Bukti Transfer</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Aksi Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="py-4 px-4">
                        <p className="font-bold text-slate-900">
                          {tx.profiles?.full_name || 'Tanpa Nama'}
                        </p>
                        <p className="text-xs text-slate-500">{tx.profiles?.whatsapp || '-'}</p>
                      </td>
                      <td className="py-4 px-4 font-medium text-slate-800">
                        {tx.tracks?.title || tx.tracks?.name || tx.track_id}
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-extrabold text-blue-950 text-base">
                          {formatRupiah(tx.total_amount)}
                        </span>
                        <span className="block text-xs text-amber-700">
                          Kode unik: +{tx.unique_code}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        {tx.proof_url ? (
                          <a
                            href={tx.proof_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-800 font-semibold hover:underline"
                          >
                            Lihat Bukti
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Belum upload</span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        {tx.status === 'verified' && (
                          <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Aktif
                          </span>
                        )}
                        {tx.status === 'pending' && (
                          <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full">
                            <Clock className="w-3.5 h-3.5" />
                            Menunggu
                          </span>
                        )}
                        {tx.status === 'rejected' && (
                          <span className="inline-flex items-center gap-1 bg-red-100 text-red-800 text-xs font-bold px-2.5 py-1 rounded-full">
                            <XCircle className="w-3.5 h-3.5" />
                            Ditolak
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right space-x-2">
                        {tx.status !== 'verified' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(tx.id, 'verified')}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg transition"
                          >
                            Terima &amp; Aktifkan
                          </button>
                        )}
                        {tx.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(tx.id, 'rejected')}
                            className="bg-slate-200 hover:bg-red-100 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-2 rounded-lg transition"
                          >
                            Tolak
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
