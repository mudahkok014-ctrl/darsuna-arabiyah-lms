'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ArabicText from '@/components/ArabicText';
import {
  ArrowLeft,
  Dices,
  Flag,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface MiniChallenge {
  id: number;
  category: string;
  arabic: string;
  question: string;
  options: string[];
  correct: number;
}

interface ActiveChallenge {
  type: 'ladder' | 'tile';
  challenge: MiniChallenge;
  targetSquare: number;
}

interface LadderDef {
  from: number;
  to: number;
}

interface SnakeDef {
  from: number;
  to: number;
  bodyColor: string;
  patternColor: string;
  bellyColor: string;
  curveBend: number;
}

const LADDER_LIST: LadderDef[] = [
  { from: 3, to: 11 },
  { from: 7, to: 16 },
  { from: 14, to: 22 },
];

const SNAKE_LIST: SnakeDef[] = [
  {
    from: 13,
    to: 5,
    bodyColor: '#15803d',
    patternColor: '#bef264',
    bellyColor: '#dcfce7',
    curveBend: 48,
  },
  {
    from: 19,
    to: 9,
    bodyColor: '#dc2626',
    patternColor: '#fde047',
    bellyColor: '#fee2e2',
    curveBend: 55,
  },
  {
    from: 24,
    to: 15,
    bodyColor: '#7c3aed',
    patternColor: '#f9a8d4',
    bellyColor: '#ede9fe',
    curveBend: -46,
  },
];

const LADDERS: Record<number, number> = Object.fromEntries(
  LADDER_LIST.map((l) => [l.from, l.to])
);
const SNAKES: Record<number, number> = Object.fromEntries(
  SNAKE_LIST.map((s) => [s.from, s.to])
);

const CHALLENGE_TILES = new Set([4, 6, 9, 12, 17, 20, 22]);
const ROLL_DURATION_MS = 3500;

const TILE_PALETTE = [
  'bg-amber-100/90 border-amber-300/80',
  'bg-sky-100/90 border-sky-300/80',
  'bg-emerald-100/90 border-emerald-300/80',
  'bg-rose-100/90 border-rose-300/80',
  'bg-violet-100/90 border-violet-300/80',
  'bg-orange-100/90 border-orange-300/80',
  'bg-teal-100/90 border-teal-300/80',
  'bg-fuchsia-100/90 border-fuchsia-300/80',
  'bg-lime-100/90 border-lime-300/80',
  'bg-cyan-100/90 border-cyan-300/80',
  'bg-yellow-100/90 border-yellow-300/80',
  'bg-indigo-100/90 border-indigo-300/80',
  'bg-pink-100/90 border-pink-300/80',
  'bg-stone-100/95 border-stone-300/80',
  'bg-blue-100/90 border-blue-300/80',
  'bg-green-100/90 border-green-300/80',
  'bg-red-100/85 border-red-300/80',
  'bg-purple-100/90 border-purple-300/80',
  'bg-amber-50 border-amber-300/90',
  'bg-sky-50 border-sky-300/90',
  'bg-emerald-50 border-emerald-300/90',
  'bg-rose-50 border-rose-300/90',
  'bg-indigo-50 border-indigo-300/90',
  'bg-teal-50 border-teal-300/90',
  'bg-gradient-to-br from-amber-200 via-yellow-100 to-amber-300 border-amber-500',
];

const ARABIC_CHALLENGES: MiniChallenge[] = [
  {
    id: 1,
    category: 'Mufradat',
    arabic: 'كِتَابٌ جَدِيدٌ',
    question: 'Apa arti frasa bahasa Arab di atas?',
    options: ['Buku baru', 'Pena lama', 'Meja besar'],
    correct: 0,
  },
  {
    id: 2,
    category: 'Nahwu',
    arabic: 'يَكْتُبُ الطَّالِبُ الدَّرْسَ',
    question: 'Kata "الطَّالِبُ" berkedudukan sebagai...',
    options: ["Maf'ul Bih (Objek)", "Fa'il (Pelaku)", "Fi'il (Kata Kerja)"],
    correct: 1,
  },
  {
    id: 3,
    category: 'Muhadatsah',
    arabic: 'إِلَى أَيْنَ تَذْهَبُ؟',
    question: 'Ungkapan ini digunakan untuk menanyakan...',
    options: ['Ke mana kamu pergi?', 'Kapan kamu pulang?', 'Siapa namamu?'],
    correct: 0,
  },
  {
    id: 4,
    category: 'Muhadatsah',
    arabic: 'صَبَاحُ الخَيْرِ',
    question: 'Jawaban yang paling tepat untuk sapaan di atas adalah...',
    options: ['صَبَاحُ النُّورِ', 'مَسَاءُ الخَيْرِ', 'مَعَ السَّلَامَةِ'],
    correct: 0,
  },
  {
    id: 5,
    category: 'Nahwu',
    arabic: 'الْمَسْجِدُ كَبِيرٌ',
    question: 'Kata "الْمَسْجِدُ" pada jumlah ismiyyah tersebut adalah...',
    options: ['Khabar', 'Mubtada', 'Harf Jar'],
    correct: 1,
  },
  {
    id: 6,
    category: 'Sharaf',
    arabic: 'ذَهَبَ — يَذْهَبُ',
    question: 'Bentuk kata "يَذْهَبُ" termasuk jenis...',
    options: ["Fi'il Madhi", "Fi'il Mudhari'", "Fi'il Amr"],
    correct: 1,
  },
  {
    id: 7,
    category: 'Mufradat',
    arabic: 'مَدْرَسَةٌ وَاسِعَةٌ',
    question: 'Apa arti dari "وَاسِعَةٌ" dalam frasa tersebut?',
    options: ['Luas', 'Sempit', 'Tinggi'],
    correct: 0,
  },
  {
    id: 8,
    category: 'Nahwu',
    arabic: 'فِي البَيْتِ',
    question: 'Harakat akhir kata "البَيْتِ" menjadi kasrah karena diawali...',
    options: ['Harf Jar (فِي)', 'Huruf Nida', "Fi'il Amr"],
    correct: 0,
  },
  {
    id: 9,
    category: 'Muhadatsah',
    arabic: 'كَيْفَ حَالُكَ؟',
    question: 'Makna dari ungkapan di atas adalah...',
    options: ['Di mana rumahmu?', 'Bagaimana kabarmu?', 'Berapa umurmu?'],
    correct: 1,
  },
  {
    id: 10,
    category: 'Sharaf',
    arabic: 'اُكْتُبْ',
    question: 'Kata kerja perintah di atas berarti...',
    options: ['Bacalah!', 'Tulislah!', 'Duduklah!'],
    correct: 1,
  },
  {
    id: 11,
    category: 'Mufradat',
    arabic: 'قَلَمٌ وَدَفْتَرٌ',
    question: 'Apa arti dari "دَفْتَرٌ"?',
    options: ['Papan tulis', 'Buku catatan', 'Penghapus'],
    correct: 1,
  },
  {
    id: 12,
    category: 'Nahwu',
    arabic: 'طَالِبَانِ مُجْتَهِدَانِ',
    question: 'Akhiran "انِ" menunjukkan bahwa kata tersebut berbentuk...',
    options: ['Mufrad (Tunggal)', 'Mutsanna (Dua)', 'Jamak (Banyak)'],
    correct: 1,
  },
];

const PIP_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function getSquareGridPos(num: number): {
  rowFromTop: number;
  col: number;
  cx: number;
  cy: number;
} {
  const zeroBased = Math.max(0, Math.min(24, num - 1));
  const rowFromBottom = Math.floor(zeroBased / 5);
  const rowFromTop = 4 - rowFromBottom;
  const colInRow = zeroBased % 5;
  const col = rowFromBottom % 2 === 0 ? colInRow : 4 - colInRow;
  return {
    rowFromTop,
    col,
    cx: col * 100 + 50,
    cy: rowFromTop * 100 + 50,
  };
}

const BOARD_CELLS: number[] = (() => {
  const cells: number[] = [];
  for (let rowFromTop = 0; rowFromTop < 5; rowFromTop++) {
    const rowFromBottom = 4 - rowFromTop;
    for (let col = 0; col < 5; col++) {
      const num =
        rowFromBottom % 2 === 0
          ? rowFromBottom * 5 + col + 1
          : rowFromBottom * 5 + (5 - col);
      cells.push(num);
    }
  }
  return cells;
})();

function getAudioContext(
  ctxRef: React.MutableRefObject<AudioContext | null>
): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!ctxRef.current) {
    ctxRef.current = new AudioCtx();
  }
  if (ctxRef.current.state === 'suspended') {
    void ctxRef.current.resume();
  }
  return ctxRef.current;
}

function closeAudioContext(
  ctxRef: React.MutableRefObject<AudioContext | null>
) {
  if (ctxRef.current) {
    void ctxRef.current.close();
    ctxRef.current = null;
  }
}

function playDiceTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  pitchOffset = 0
) {
  const ctx = getAudioContext(ctxRef);
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(260 + pitchOffset, now);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.045);

  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.055);
}

function playStepHop(ctxRef: React.MutableRefObject<AudioContext | null>) {
  const ctx = getAudioContext(ctxRef);
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(360, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.06);

  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.075);
}

function playDiceLand(ctxRef: React.MutableRefObject<AudioContext | null>) {
  const ctx = getAudioContext(ctxRef);
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(320, now + 0.14);

  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.17);
}

function playFeedbackTone(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  kind: 'success' | 'penalty' | 'win'
) {
  const ctx = getAudioContext(ctxRef);
  if (!ctx) return;

  const notes =
    kind === 'win'
      ? [523.25, 659.25, 783.99, 1046.5]
      : kind === 'success'
        ? [440, 554.37, 659.25]
        : [330, 246.94, 196];

  notes.forEach((freq, i) => {
    const start = ctx.currentTime + i * 0.09;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = kind === 'penalty' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(kind === 'penalty' ? 0.08 : 0.14, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.24);
  });
}

function pickRandomChallenge(lastId: number | null): MiniChallenge {
  const pool =
    ARABIC_CHALLENGES.length > 1 && lastId !== null
      ? ARABIC_CHALLENGES.filter((item) => item.id !== lastId)
      : ARABIC_CHALLENGES;
  return pool[Math.floor(Math.random() * pool.length)];
}

function WoodenLadderSvg({ ladder }: { ladder: LadderDef }) {
  const start = getSquareGridPos(ladder.from);
  const end = getSquareGridPos(ladder.to);
  const dx = end.cx - start.cx;
  const dy = end.cy - start.cy;
  const length = Math.hypot(dx, dy);
  const nx = (-dy / length) * 12;
  const ny = (dx / length) * 12;

  const rungCount = Math.max(5, Math.floor(length / 30));
  const rungs = Array.from({ length: rungCount }, (_, idx) => {
    const t = (idx + 1) / (rungCount + 1);
    const rx = start.cx + dx * t;
    const ry = start.cy + dy * t;
    return {
      x1: rx - nx,
      y1: ry - ny,
      x2: rx + nx,
      y2: ry + ny,
    };
  });

  return (
    <g filter="url(#boardShadow)">
      {/* Tiang kiri & kanan */}
      <line
        x1={start.cx - nx}
        y1={start.cy - ny}
        x2={end.cx - nx}
        y2={end.cy - ny}
        stroke="#78350f"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <line
        x1={start.cx - nx}
        y1={start.cy - ny}
        x2={end.cx - nx}
        y2={end.cy - ny}
        stroke="#d97706"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <line
        x1={start.cx + nx}
        y1={start.cy + ny}
        x2={end.cx + nx}
        y2={end.cy + ny}
        stroke="#78350f"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <line
        x1={start.cx + nx}
        y1={start.cy + ny}
        x2={end.cx + nx}
        y2={end.cy + ny}
        stroke="#d97706"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Anak tangga */}
      {rungs.map((r, i) => (
        <g key={i}>
          <line
            x1={r.x1}
            y1={r.y1}
            x2={r.x2}
            y2={r.y2}
            stroke="#78350f"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <line
            x1={r.x1}
            y1={r.y1}
            x2={r.x2}
            y2={r.y2}
            stroke="#fbbf24"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  );
}

function RealisticSnakeSvg({ snake }: { snake: SnakeDef }) {
  const head = getSquareGridPos(snake.from);
  const tail = getSquareGridPos(snake.to);
  const dx = tail.cx - head.cx;
  const dy = tail.cy - head.cy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const c1x = head.cx + dx * 0.32 + nx * snake.curveBend;
  const c1y = head.cy + dy * 0.32 + ny * snake.curveBend;
  const c2x = head.cx + dx * 0.68 - nx * snake.curveBend;
  const c2y = head.cy + dy * 0.68 - ny * snake.curveBend;

  const pathD = `M ${head.cx} ${head.cy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tail.cx} ${tail.cy}`;

  // Sudut kepala menghadap arah pangkal leher
  const angleRad = Math.atan2(head.cy - c1y, head.cx - c1x);
  const angleDeg = (angleRad * 180) / Math.PI;

  return (
    <g filter="url(#boardShadow)">
      {/* Outline gelap tubuh ular */}
      <path
        d={pathD}
        fill="none"
        stroke="#1e293b"
        strokeWidth="17"
        strokeLinecap="round"
      />
      {/* Warna utama tubuh ular */}
      <path
        d={pathD}
        fill="none"
        stroke={snake.bodyColor}
        strokeWidth="13"
        strokeLinecap="round"
      />
      {/* Corak sisik / belang ular */}
      <path
        d={pathD}
        fill="none"
        stroke={snake.patternColor}
        strokeWidth="6.5"
        strokeDasharray="6 11"
        strokeLinecap="round"
      />
      {/* Garis perut tipis */}
      <path
        d={pathD}
        fill="none"
        stroke={snake.bellyColor}
        strokeWidth="2.5"
        strokeOpacity="0.65"
        strokeLinecap="round"
      />

      {/* Kepala ular */}
      <g transform={`translate(${head.cx}, ${head.cy}) rotate(${angleDeg})`}>
        {/* Lidah bercabang */}
        <path
          d="M 10 0 L 21 0 M 17 0 L 23 -4 M 17 0 L 23 4"
          stroke="#ef4444"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
        {/* Bentuk kepala */}
        <ellipse
          cx="2"
          cy="0"
          rx="13"
          ry="10.5"
          fill={snake.bodyColor}
          stroke="#1e293b"
          strokeWidth="2.2"
        />
        {/* Mata kiri & kanan */}
        <circle cx="5" cy="-5" r="3.4" fill="#ffffff" />
        <circle cx="5" cy="5" r="3.4" fill="#ffffff" />
        <circle cx="6" cy="-5" r="1.7" fill="#0f172a" />
        <circle cx="6" cy="5" r="1.7" fill="#0f172a" />
      </g>
    </g>
  );
}

function DiceCube({ value, isRolling }: { value: number; isRolling: boolean }) {
  const pips = PIP_LAYOUTS[value] ?? PIP_LAYOUTS[1];

  return (
    <div
      className={`relative flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-white to-amber-50 p-2.5 shadow-md transition-transform duration-200 ${
        isRolling ? 'animate-spin scale-110 ring-4 ring-amber-300/60' : 'scale-100'
      }`}
      aria-label={`Dadu menunjukkan angka ${value}`}
    >
      <div className="grid h-full w-full grid-cols-3 grid-rows-3 place-items-center gap-0.5">
        {Array.from({ length: 9 }, (_, index) => (
          <span
            key={index}
            className={`h-2.5 w-2.5 rounded-full transition-opacity ${
              pips.includes(index) ? 'bg-blue-950 opacity-100' : 'opacity-0'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function DarsunaToken() {
  return (
    <div
      className="relative flex h-11 w-11 items-center justify-center drop-shadow-[0_4px_6px_rgba(15,23,42,0.5)] sm:h-12 sm:w-12"
      title="Pion Darsuna Arabiyah (Lughatul Dhad)"
    >
      <svg
        viewBox="0 0 64 64"
        className="h-full w-full"
        aria-label="Pion Darsuna Arabiyah"
      >
        <rect
          x="14"
          y="14"
          width="36"
          height="36"
          rx="4"
          fill="#172554"
          stroke="#fbbf24"
          strokeWidth="3"
        />
        <rect
          x="14"
          y="14"
          width="36"
          height="36"
          rx="4"
          transform="rotate(45 32 32)"
          fill="#1e3a8a"
          stroke="#fbbf24"
          strokeWidth="3"
        />
        <circle
          cx="32"
          cy="32"
          r="15"
          fill="#064e3b"
          stroke="#fde68a"
          strokeWidth="2"
        />
      </svg>
      <span
        dir="rtl"
        lang="ar"
        className="pointer-events-none absolute font-serif text-base font-extrabold text-amber-300 sm:text-lg"
      >
        ض
      </span>
    </div>
  );
}

export default function SnakeLadderGamePage() {
  const [position, setPosition] = useState(1);
  const [dice, setDice] = useState<number | null>(null);
  const [displayDice, setDisplayDice] = useState(1);
  const [isMoving, setIsMoving] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [message, setMessage] = useState(
    'Lempar dadu untuk memulai perjalanan Darsuna Arabiyah!'
  );
  const [activeChallenge, setActiveChallenge] =
    useState<ActiveChallenge | null>(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const rollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stepIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastChallengeIdRef = useRef<number | null>(null);

  const clearAllTimers = () => {
    if (rollIntervalRef.current) {
      clearInterval(rollIntervalRef.current);
      rollIntervalRef.current = null;
    }
    if (rollTimeoutRef.current) {
      clearTimeout(rollTimeoutRef.current);
      rollTimeoutRef.current = null;
    }
    if (stepIntervalRef.current) {
      clearInterval(stepIntervalRef.current);
      stepIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAllTimers();
      closeAudioContext(audioCtxRef);
    };
  }, []);

  const resolveLandingSquare = (finalSquare: number, rolled: number) => {
    if (LADDERS[finalSquare]) {
      const challenge = pickRandomChallenge(lastChallengeIdRef.current);
      lastChallengeIdRef.current = challenge.id;
      setActiveChallenge({
        type: 'ladder',
        challenge,
        targetSquare: LADDERS[finalSquare],
      });
      setMessage(
        `Dadu ${rolled}! Berhenti di kotak ${finalSquare} (Tangga!). Jawab soal ini untuk naik ke kotak ${LADDERS[finalSquare]}!`
      );
      return;
    }

    if (SNAKES[finalSquare]) {
      setTimeout(() => {
        setPosition(SNAKES[finalSquare]);
        if (soundEnabled) {
          playFeedbackTone(audioCtxRef, 'penalty');
        }
        setMessage(
          `Dadu ${rolled}! Ups, kena ular di kotak ${finalSquare}, meluncur turun ke kotak ${SNAKES[finalSquare]}.`
        );
      }, 280);
      return;
    }

    if (CHALLENGE_TILES.has(finalSquare)) {
      const challenge = pickRandomChallenge(lastChallengeIdRef.current);
      lastChallengeIdRef.current = challenge.id;
      setActiveChallenge({
        type: 'tile',
        challenge,
        targetSquare: Math.min(25, finalSquare + 1),
      });
      setMessage(
        `Dadu ${rolled}! Anda mendarat di Petak Soal ${finalSquare}. Jawab benar untuk bonus maju ke kotak ${Math.min(25, finalSquare + 1)}!`
      );
      return;
    }

    if (finalSquare === 25) {
      if (soundEnabled) {
        playFeedbackTone(audioCtxRef, 'win');
      }
      setMessage(
        'Mabruk! Pion Darsuna Arabiyah mencapai garis finis Ular Tangga!'
      );
    } else {
      setMessage(
        `Dadu keluar angka ${rolled}. Anda maju ke kotak ${finalSquare}.`
      );
    }
  };

  const rollDice = () => {
    if (isRolling || isMoving || activeChallenge || position >= 25) return;

    clearAllTimers();
    setIsRolling(true);
    setMessage('Dadu sedang berputar... bersiap melangkah!');

    if (soundEnabled) {
      playDiceTick(audioCtxRef, 40);
    }

    let tickStep = 0;
    rollIntervalRef.current = setInterval(() => {
      tickStep += 1;
      const previewFace = Math.floor(Math.random() * 6) + 1;
      setDisplayDice(previewFace);
      if (soundEnabled && tickStep % 2 === 0) {
        playDiceTick(audioCtxRef, (tickStep % 5) * 35);
      }
    }, 120);

    rollTimeoutRef.current = setTimeout(() => {
      clearAllTimers();

      const rolled = Math.floor(Math.random() * 6) + 1;
      setDice(rolled);
      setDisplayDice(rolled);
      setIsRolling(false);

      if (soundEnabled) {
        playDiceLand(audioCtxRef);
      }

      const targetPos = Math.min(25, position + rolled);
      let currentStep = position;
      setIsMoving(true);

      stepIntervalRef.current = setInterval(() => {
        currentStep += 1;
        setPosition(currentStep);
        if (soundEnabled) {
          playStepHop(audioCtxRef);
        }

        if (currentStep >= targetPos) {
          if (stepIntervalRef.current) {
            clearInterval(stepIntervalRef.current);
            stepIntervalRef.current = null;
          }
          setIsMoving(false);
          resolveLandingSquare(targetPos, rolled);
        }
      }, 210);
    }, ROLL_DURATION_MS);
  };

  const handleAnswerChallenge = (idx: number) => {
    if (!activeChallenge) return;
    const isCorrect = idx === activeChallenge.challenge.correct;
    setAnsweredCount((prev) => prev + 1);

    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      const nextSquare = activeChallenge.targetSquare;
      setPosition(nextSquare);

      if (soundEnabled) {
        playFeedbackTone(
          audioCtxRef,
          nextSquare === 25 ? 'win' : 'success'
        );
      }

      if (nextSquare === 25) {
        setMessage(
          'Mumtaz! Jawaban benar membawa pion Anda langsung ke garis finis kotak 25!'
        );
      } else if (activeChallenge.type === 'ladder') {
        setMessage(
          `Jawaban Benar! Pion naik tangga ke kotak ${nextSquare}!`
        );
      } else {
        setMessage(
          `Mumtaz! Jawaban benar, bonus maju ke kotak ${nextSquare}!`
        );
      }
    } else {
      if (soundEnabled) {
        playFeedbackTone(audioCtxRef, 'penalty');
      }
      if (activeChallenge.type === 'ladder') {
        setMessage(
          'Jawaban kurang tepat, Anda tetap bertahan di kotak saat ini.'
        );
      } else {
        const fallbackSquare = Math.max(1, position - 1);
        setPosition(fallbackSquare);
        setMessage(
          `Jawaban kurang tepat, pion mundur 1 langkah ke kotak ${fallbackSquare}.`
        );
      }
    }

    setActiveChallenge(null);
  };

  const handleResetGame = () => {
    clearAllTimers();
    setPosition(1);
    setDice(null);
    setDisplayDice(1);
    setIsRolling(false);
    setIsMoving(false);
    setActiveChallenge(null);
    setAnsweredCount(0);
    setCorrectCount(0);
    setMessage('Permainan diulang! Lempar dadu untuk mulai dari kotak 1.');
  };

  const tokenPos = getSquareGridPos(position);

  return (
    <div className="min-h-screen bg-stone-100 py-8 px-4">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Ruang Belajar
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-4 w-4 text-emerald-600" />
                  Suara Aktif
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-slate-400" />
                  Suara Mati
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleResetGame}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Ulangi
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-md sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold uppercase text-amber-800">
                Ice Breaking Evaluasi
              </span>
              <h1 className="mt-2 text-xl font-bold text-blue-950">
                Ular Tangga Bahasa Arab (Kotak 1 – 25)
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Posisi Pion: <strong>Kotak {position}</strong> • Soal Dijawab:{' '}
                <strong>
                  {correctCount}/{answeredCount}
                </strong>{' '}
                benar
              </p>
            </div>

            <div className="flex items-center gap-4">
              <DiceCube value={displayDice} isRolling={isRolling} />
              <button
                type="button"
                onClick={rollDice}
                disabled={
                  isRolling || isMoving || !!activeChallenge || position >= 25
                }
                className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-3.5 font-bold text-white shadow transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Dices
                  className={`h-5 w-5 text-amber-400 ${isRolling ? 'animate-bounce' : ''}`}
                />
                {isRolling
                  ? 'Mengocok Dadu...'
                  : isMoving
                    ? 'Pion Melangkah...'
                    : dice
                      ? `Lempar Dadu (Terakhir: ${dice})`
                      : 'Lempar Dadu'}
              </button>
            </div>
          </div>

          <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-950">
            {message}
          </div>

          {/* Modal Tantangan Tangga / Petak Soal */}
          {activeChallenge && (
            <div className="mb-5 rounded-2xl border-2 border-amber-400 bg-amber-50 p-5 shadow-sm">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-800">
                  <Sparkles className="h-4 w-4" />
                  {activeChallenge.type === 'ladder'
                    ? 'Tantangan Naik Tangga'
                    : 'Tantangan Petak Soal'}
                </p>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-blue-900">
                  {activeChallenge.challenge.category}
                </span>
              </div>
              <ArabicText as="p" size="xl" className="mb-2 text-blue-950">
                {activeChallenge.challenge.arabic}
              </ArabicText>
              <p className="mb-3 text-sm font-bold text-slate-900">
                {activeChallenge.challenge.question}
              </p>
              <div className="flex flex-wrap gap-2">
                {activeChallenge.challenge.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleAnswerChallenge(i)}
                    className="rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-blue-900 hover:text-white"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Legenda Papan */}
          <div className="mb-4 flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-amber-600" />
              Tangga (Naik)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-red-600" />
              Ular (Turun)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <HelpCircle className="h-3.5 w-3.5 text-indigo-700" />
              Petak Soal Bahasa Arab
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-amber-600" />
              Finis (25)
            </span>
          </div>

          {/* Bingkai Papan Ular Tangga Realistis */}
          <div className="rounded-2xl border-4 border-amber-900/75 bg-gradient-to-br from-amber-800 via-amber-900 to-stone-900 p-2.5 shadow-xl sm:p-3.5">
            <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-white shadow-inner">
              {/* Layer 1: Grid 5x5 Zig-Zag Berwarna */}
              <div className="grid h-full w-full grid-cols-5 grid-rows-5 gap-0.5 bg-stone-300 p-0.5">
                {BOARD_CELLS.map((num) => {
                  const palette = TILE_PALETTE[(num - 1) % TILE_PALETTE.length];
                  const isQuizTile = CHALLENGE_TILES.has(num);

                  return (
                    <div
                      key={num}
                      className={`relative flex flex-col justify-between rounded-md border p-1.5 sm:p-2 ${palette}`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-white/80 px-1 text-[11px] font-extrabold text-slate-800 shadow-2xs sm:text-xs">
                          {num}
                        </span>

                        {num === 25 && (
                          <Trophy className="h-4 w-4 text-amber-600 sm:h-5 sm:w-5" />
                        )}
                        {num === 1 && (
                          <Flag className="h-3.5 w-3.5 text-emerald-700 sm:h-4 sm:w-4" />
                        )}
                        {isQuizTile && num !== 25 && (
                          <span
                            title="Petak Soal Bahasa Arab"
                            className="inline-flex items-center rounded-full bg-indigo-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white"
                          >
                            ?
                          </span>
                        )}
                      </div>

                      <div className="flex items-end justify-between text-[9px] font-bold sm:text-[10px]">
                        {num === 1 && (
                          <span className="text-emerald-800">MULAI</span>
                        )}
                        {num === 25 && (
                          <span className="text-amber-900">FINIS</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Layer 2: Ilustrasi SVG Tangga Kayu & Ular */}
              <svg
                viewBox="0 0 500 500"
                className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <filter
                    id="boardShadow"
                    x="-20%"
                    y="-20%"
                    width="140%"
                    height="140%"
                  >
                    <feDropShadow
                      dx="2"
                      dy="3"
                      stdDeviation="2.5"
                      floodColor="#0f172a"
                      floodOpacity="0.32"
                    />
                  </filter>
                </defs>

                {LADDER_LIST.map((ladder) => (
                  <WoodenLadderSvg
                    key={`ladder-${ladder.from}-${ladder.to}`}
                    ladder={ladder}
                  />
                ))}

                {SNAKE_LIST.map((snake) => (
                  <RealisticSnakeSvg
                    key={`snake-${snake.from}-${snake.to}`}
                    snake={snake}
                  />
                ))}
              </svg>

              {/* Layer 3: Pion Darsuna Arabiyah yang Bergerak Halus */}
              <div
                className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-in-out"
                style={{
                  left: `${(tokenPos.col + 0.5) * 20}%`,
                  top: `${(tokenPos.rowFromTop + 0.5) * 20}%`,
                }}
              >
                <DarsunaToken />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
