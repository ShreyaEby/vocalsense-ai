import React, { useEffect, useRef } from 'react';

interface LiveOscilloscopeProps {
  getWaveformBuffer: () => Float32Array | null;
  isActive: boolean;
  isVoiced: boolean;
  energyDb: number;
  pitchHz: number;
  congruenceScore: number;
}

export const LiveOscilloscope: React.FC<LiveOscilloscopeProps> = ({
  getWaveformBuffer,
  isActive,
  isVoiced,
  energyDb,
  pitchHz,
  congruenceScore,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ isActive, isVoiced, congruenceScore });

  useEffect(() => {
    propsRef.current = { isActive, isVoiced, congruenceScore };
  }, [isActive, isVoiced, congruenceScore]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }

      const w = canvas.width;
      const h = canvas.height;
      const midY = h / 2;

      ctx.clearRect(0, 0, w, h);

      // Subtle center baseline & target amplitude guide bands
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1 * dpr;
      ctx.setLineDash([4 * dpr, 6 * dpr]);
      ctx.beginPath();
      ctx.moveTo(0, midY - h * 0.24);
      ctx.lineTo(w, midY - h * 0.24);
      ctx.moveTo(0, midY + h * 0.24);
      ctx.lineTo(w, midY + h * 0.24);
      ctx.stroke();
      ctx.restore();

      // Determine stroke color by congruence state
      const { isActive: active, isVoiced: voiced, congruenceScore: cong } = propsRef.current;
      const accent = !active
        ? '#64748b'
        : cong >= 80
          ? '#10b981'
          : cong >= 60
            ? '#f59e0b'
            : '#f43f5e';

      const buffer = active ? getWaveformBuffer() : null;

      ctx.save();
      ctx.lineWidth = (voiced ? 2.6 : 1.7) * dpr;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
      grad.addColorStop(0.5, accent);
      grad.addColorStop(1, 'rgba(34, 211, 238, 0.55)');
      ctx.strokeStyle = grad;

      if (voiced && active) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = 12 * dpr;
      }

      ctx.beginPath();
      if (buffer && active) {
        const step = buffer.length / w;
        for (let x = 0; x < w; x += 2) {
          const idx = Math.floor(x * step);
          const v = buffer[idx] || 0;
          const amp = Math.max(-0.46, Math.min(0.46, v * 2.1));
          const y = midY + amp * h;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      } else {
        // Gentle idle breathing wave
        phase += 0.03;
        for (let x = 0; x < w; x += 3) {
          const nx = x / w;
          const env = Math.sin(nx * Math.PI);
          const y = midY + Math.sin(nx * 14 + phase) * h * 0.04 * env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [getWaveformBuffer]);

  const energyPct = Math.max(4, Math.min(100, Math.round(((energyDb + 55) / 48) * 100)));

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#070b14] p-4 shadow-inner">
      <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-400">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              !isActive ? 'bg-slate-600' : isVoiced ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400/70'
            }`}
          />
          <span className="font-mono-num uppercase tracking-wider">
            {!isActive ? 'Mic Standby' : isVoiced ? 'Voice Signal Active' : 'Listening / Pause'}
          </span>
        </div>
        <div className="flex items-center gap-4 font-mono-num">
          <span>
            F0: <strong className="text-cyan-300">{pitchHz > 0 ? `${pitchHz} Hz` : '—'}</strong>
          </span>
          <span>
            RMS: <strong className="text-indigo-300">{energyDb > -58 ? `${energyDb} dB` : '—'}</strong>
          </span>
        </div>
      </div>

      <canvas ref={canvasRef} className="h-28 w-full sm:h-32" />

      {/* Energy meter strip */}
      <div className="mt-2 flex items-center gap-3">
        <span className="text-[10px] font-mono-num uppercase tracking-wider text-slate-500">Projection</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800/90">
          <div
            className="h-full rounded-full transition-all duration-75"
            style={{
              width: `${isActive ? energyPct : 4}%`,
              background:
                energyPct > 78
                  ? 'linear-gradient(90deg, #10b981, #f59e0b)'
                  : energyPct > 35
                    ? 'linear-gradient(90deg, #6366f1, #22d3ee)'
                    : '#475569',
            }}
          />
        </div>
        <span className="w-10 text-right text-[10px] font-mono-num text-slate-400">
          {isActive ? `${energyPct}%` : '0%'}
        </span>
      </div>
    </div>
  );
};
