import { useEffect, useState } from 'react';

const STATUS_LINES = [
  'Connecting to Frendzo…',
  'Syncing live workspace…',
  'Ready.',
];

export default function LoadingScreen({ onComplete, duration = 1400 }) {
  const [lineIndex, setLineIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setLineIndex(1), Math.round(duration * 0.42));
    const t2 = setTimeout(() => setLineIndex(2), Math.round(duration * 0.8));
    const t3 = setTimeout(() => setLeaving(true), Math.max(0, duration - 220));
    const t4 = setTimeout(() => onComplete?.(), duration);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [duration, onComplete]);

  return (
    <div
      className={`min-h-screen flex items-center justify-center p-6 relative overflow-hidden bg-[#050a18] transition-opacity duration-200 ${
        leaving ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle ocean radial glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(14, 165, 233, 0.16), transparent 45%)',
        }}
      />

      <div className="relative flex flex-col items-center text-center fz-fade-in">
        {/* Soft breathing halo + crisp logo */}
        <div className="relative mb-6">
          <div className="absolute -inset-4 rounded-[28px] bg-gradient-to-tr from-[#2563eb] to-[#00d2ff] opacity-25 blur-2xl animate-pulse" />
          <img
            src="/frendzo-logo.jpg"
            alt="Frendzo"
            className="relative w-20 h-20 rounded-2xl object-cover ring-1 ring-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
          />
        </div>

        {/* Clean Wordmark */}
        <div className="text-3xl font-extrabold tracking-tight text-white">
          Frend
          <span className="bg-gradient-to-r from-[#38bdf8] to-[#00d2ff] bg-clip-text text-transparent">
            zo
          </span>
        </div>

        {/* Razor-thin shimmer bar */}
        <div className="w-44 h-[3px] rounded-full bg-white/[0.08] overflow-hidden mt-5 relative">
          <div
            className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#00d2ff] to-[#2563eb]"
            style={{
              animation: 'fzSlide 1.05s ease-in-out infinite',
            }}
          />
        </div>

        {/* Subtle status caption */}
        <p className="text-xs font-medium text-slate-400 mt-4 tracking-wide">
          {STATUS_LINES[lineIndex]}
        </p>

        {/* Minimal 3-dot wave */}
        <div className="flex items-center gap-1.5 mt-3">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:-0.2s]" />
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce [animation-delay:-0.1s]" />
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" />
        </div>
      </div>

      <style>{`
        @keyframes fzSlide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(220%); }
        }
      `}</style>
    </div>
  );
}
