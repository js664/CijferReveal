import { useEffect, useRef } from 'react';
import type { FutRank } from './fut-choreography';

export type AtmosphereBeat = 'tunnel' | 'clue-one' | 'clue-two' | 'flare' | 'card' | string;

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface StreakLine {
  angle: number;
  dist: number;
  speed: number;
  length: number;
  alpha: number;
}

interface PyroSpark {
  side: -1 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: 0 | 1;
}

/**
 * Full-viewport stadium lighting, perspective tunnel runway,
 * volumetric spotlight cones, pyro sparks, and atmospheric motes for Ultimate Team reveals.
 */
export function StadiumAtmosphere({
  rank,
  beat,
  color,
  reduced = false,
}: {
  rank: FutRank;
  beat: AtmosphereBeat;
  color: string;
  reduced?: boolean;
}) {
  const prefersReduced =
    reduced ||
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const beatRef = useRef(beat);
  const flareAtRef = useRef<number | null>(null);

  useEffect(() => {
    beatRef.current = beat;
    if (beat === 'tunnel') {
      flareAtRef.current = null;
    } else if ((beat === 'flare' || beat === 'card') && flareAtRef.current === null) {
      flareAtRef.current = performance.now();
    }
  }, [beat]);

  useEffect(() => {
    if (prefersReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const moteCount = rank === 'icon' ? 95 : rank === 'walkout' ? 72 : rank === 'board' ? 42 : 20;
    const motes: DustMote[] = Array.from({ length: moteCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.25 - Math.random() * 0.65,
      size: 0.9 + Math.random() * 2.1,
      alpha: 0.18 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    const streakCount = rank === 'icon' ? 38 : rank === 'walkout' ? 28 : rank === 'board' ? 16 : 8;
    const streaks: StreakLine[] = Array.from({ length: streakCount }, (_, i) => ({
      angle: (i / streakCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.16,
      dist: 0.08 + Math.random() * 0.72,
      speed: 0.005 + Math.random() * 0.009,
      length: 0.06 + Math.random() * 0.14,
      alpha: 0.12 + Math.random() * 0.35,
    }));

    const pyroCount = rank === 'icon' ? 52 : rank === 'walkout' ? 34 : 0;
    const spawnPyroSpark = (side: -1 | 1, stagger = false): PyroSpark => {
      const maxLife = 0.55 + Math.random() * 0.65;
      const baseX = side === -1 ? width * (0.1 + Math.random() * 0.1) : width * (0.8 + Math.random() * 0.1);
      return {
        side,
        x: baseX,
        y: height * (0.86 + Math.random() * 0.12),
        vx: -side * (0.45 + Math.random() * 1.15) + (Math.random() - 0.5) * 0.6,
        vy: -(3.6 + Math.random() * 4.4),
        life: stagger ? Math.random() * maxLife : 0,
        maxLife,
        size: 1.4 + Math.random() * 1.4,
        hue: Math.random() > 0.45 ? 1 : 0,
      };
    };
    const pyroSparks: PyroSpark[] = Array.from({ length: pyroCount }, (_, i) =>
      spawnPyroSpark(i % 2 === 0 ? -1 : 1, true),
    );

    const started = performance.now();
    let last = started;
    let frame = 0;

    const draw = (now: number) => {
      const dt = Math.min(3, Math.max(0.2, (now - last) / (1000 / 60)));
      last = now;
      const t = (now - started) / 1000;
      const currentBeat = beatRef.current;
      const flaring = currentBeat === 'flare' || currentBeat === 'card';
      const intensity =
        currentBeat === 'card'
          ? 1
          : currentBeat === 'flare'
            ? 0.96
            : currentBeat === 'clue-two'
              ? 0.74
              : currentBeat === 'clue-one'
                ? 0.52
                : 0.34;

      ctx!.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.46;
      const maxDim = Math.max(width, height);

      // 1. Perspective floor runway + horizon glow
      const floorTop = cy + height * 0.04;
      const runwayGrad = ctx!.createLinearGradient(cx, floorTop, cx, height);
      runwayGrad.addColorStop(0, `${color}${flaring ? '36' : '1f'}`);
      runwayGrad.addColorStop(0.45, `${color}12`);
      runwayGrad.addColorStop(1, 'transparent');
      ctx!.fillStyle = runwayGrad;
      ctx!.beginPath();
      ctx!.moveTo(cx - width * 0.08, floorTop);
      ctx!.lineTo(cx + width * 0.08, floorTop);
      ctx!.lineTo(cx + width * 0.62, height);
      ctx!.lineTo(cx - width * 0.62, height);
      ctx!.closePath();
      ctx!.fill();

      // Perspective runway grid rails
      ctx!.save();
      ctx!.strokeStyle = `${color}${flaring ? '44' : '24'}`;
      ctx!.lineWidth = 1;
      for (const offset of [-0.55, -0.32, -0.14, 0.14, 0.32, 0.55]) {
        ctx!.beginPath();
        ctx!.moveTo(cx + offset * width * 0.12, floorTop);
        ctx!.lineTo(cx + offset * width * 0.95, height);
        ctx!.stroke();
      }
      // Advancing horizontal depth ribs on the floor
      const ribSpeed = rank === 'standard' ? 0.35 : rank === 'board' ? 0.55 : 0.85;
      for (let i = 0; i < 6; i++) {
        const p = (t * ribSpeed + i / 6) % 1;
        const y = floorTop + p * p * (height - floorTop);
        const halfW = width * (0.08 + p * p * 0.54);
        ctx!.globalAlpha = (1 - p) * (flaring ? 0.42 : 0.22);
        ctx!.beginPath();
        ctx!.moveTo(cx - halfW, y);
        ctx!.lineTo(cx + halfW, y);
        ctx!.stroke();
      }
      ctx!.restore();

      // 2. Sweeping overhead volumetric spotlight cones
      if (rank !== 'standard') {
        const sweep = flaring ? 0 : Math.sin(t * 1.15) * width * 0.16;
        const sources = [
          { sx: width * 0.14, tx: cx - sweep * 0.7 },
          { sx: width * 0.86, tx: cx + sweep * 0.7 },
        ];
        for (const beam of sources) {
          const beamGrad = ctx!.createLinearGradient(beam.sx, -20, beam.tx, height * 0.82);
          beamGrad.addColorStop(0, `rgba(238, 244, 251, ${(0.18 * intensity).toFixed(3)})`);
          beamGrad.addColorStop(0.45, `${color}${flaring ? '2a' : '16'}`);
          beamGrad.addColorStop(1, 'transparent');
          ctx!.save();
          ctx!.globalCompositeOperation = 'screen';
          ctx!.fillStyle = beamGrad;
          ctx!.beginPath();
          ctx!.moveTo(beam.sx - 18, -20);
          ctx!.lineTo(beam.sx + 18, -20);
          ctx!.lineTo(beam.tx + width * 0.16, height * 0.88);
          ctx!.lineTo(beam.tx - width * 0.16, height * 0.88);
          ctx!.closePath();
          ctx!.fill();
          ctx!.restore();
        }
      }

      // 3. Radial tunnel speed streaks from vanishing point
      ctx!.save();
      ctx!.globalCompositeOperation = 'screen';
      for (const s of streaks) {
        s.dist += s.speed * (flaring ? 1.85 : 1) * dt;
        if (s.dist > 1) s.dist = 0.04;
        const r1 = s.dist * maxDim * 0.68;
        const r2 = (s.dist + s.length) * maxDim * 0.68;
        ctx!.strokeStyle = rank === 'walkout' || rank === 'icon' ? '#eef4fb' : color;
        ctx!.globalAlpha = s.alpha * intensity * (1 - s.dist * 0.45);
        ctx!.lineWidth = rank === 'icon' ? 1.8 : 1.25;
        ctx!.beginPath();
        ctx!.moveTo(cx + Math.cos(s.angle) * r1, cy + Math.sin(s.angle) * r1);
        ctx!.lineTo(cx + Math.cos(s.angle) * r2, cy + Math.sin(s.angle) * r2);
        ctx!.stroke();
      }
      ctx!.restore();

      // 4. Shockwave ring & bloom on flare
      if (flareAtRef.current !== null && rank !== 'standard') {
        const flareAge = (now - flareAtRef.current) / 1000;
        if (flareAge < 1.35) {
          const p = flareAge / 1.35;
          const ease = 1 - (1 - p) ** 3;
          const radius = ease * maxDim * 0.56;
          ctx!.save();
          ctx!.globalCompositeOperation = 'screen';
          ctx!.strokeStyle = rank === 'icon' ? '#be9bff' : '#eef4fb';
          ctx!.globalAlpha = (1 - p) * 0.62;
          ctx!.lineWidth = 3 * (1 - p) + 0.6;
          ctx!.beginPath();
          ctx!.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx!.stroke();
          ctx!.restore();
        }
        if (rank === 'icon' && flareAge > 0.16 && flareAge < 1.51) {
          const p2 = (flareAge - 0.16) / 1.35;
          const ease2 = 1 - (1 - p2) ** 3;
          const radius2 = ease2 * maxDim * 0.5;
          ctx!.save();
          ctx!.globalCompositeOperation = 'screen';
          ctx!.strokeStyle = '#7cc8ff';
          ctx!.globalAlpha = (1 - p2) * 0.46;
          ctx!.lineWidth = 2.4 * (1 - p2) + 0.5;
          ctx!.beginPath();
          ctx!.arc(cx, cy, radius2, 0, Math.PI * 2);
          ctx!.stroke();
          ctx!.restore();
        }
      }

      // 4b. Side pyro columns & spark plumes for walkout / icon flares
      if (flaring && pyroSparks.length > 0) {
        const plumeAlpha = currentBeat === 'flare' ? 1 : 0.45;
        ctx!.save();
        ctx!.globalCompositeOperation = 'screen';
        for (const px of [width * 0.14, width * 0.86]) {
          const colW = Math.max(24, width * 0.045);
          const colGrad = ctx!.createLinearGradient(px, height, px, height * 0.24);
          colGrad.addColorStop(0, `${color}${currentBeat === 'flare' ? '44' : '1c'}`);
          colGrad.addColorStop(0.55, rank === 'icon' ? '#be9bff20' : '#eef4fb18');
          colGrad.addColorStop(1, 'transparent');
          ctx!.fillStyle = colGrad;
          ctx!.fillRect(px - colW, height * 0.24, colW * 2, height * 0.76);
        }
        for (const s of pyroSparks) {
          s.life += dt / 60;
          if (s.life >= s.maxLife) {
            const fresh = spawnPyroSpark(s.side, false);
            s.x = fresh.x;
            s.y = fresh.y;
            s.vx = fresh.vx;
            s.vy = fresh.vy;
            s.life = 0;
            s.maxLife = fresh.maxLife;
          } else {
            s.vx *= 0.99;
            s.vy *= 0.985;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
          }
          const progress = s.life / s.maxLife;
          const alpha = Math.max(0, 1 - progress) * plumeAlpha;
          ctx!.strokeStyle =
            rank === 'icon'
              ? s.hue === 1
                ? '#be9bff'
                : '#7cc8ff'
              : s.hue === 1
                ? '#eef4fb'
                : color;
          ctx!.globalAlpha = alpha;
          ctx!.lineWidth = s.size;
          ctx!.beginPath();
          ctx!.moveTo(s.x, s.y);
          ctx!.lineTo(s.x - s.vx * 1.4, s.y - s.vy * 1.8);
          ctx!.stroke();
        }
        ctx!.restore();
      }

      // 5. Floating atmospheric dust motes / rising sparks
      ctx!.save();
      ctx!.globalCompositeOperation = 'screen';
      for (const m of motes) {
        m.x += (m.vx + Math.sin(t * 1.4 + m.phase) * 0.25) * dt;
        m.y += m.vy * (flaring ? 2.1 : 1) * dt;
        if (m.y < -12) {
          m.y = height + 10;
          m.x = Math.random() * width;
        }
        if (m.x < -12) m.x = width + 10;
        if (m.x > width + 12) m.x = -10;

        ctx!.fillStyle = flaring && m.phase > 3.1 ? '#eef4fb' : color;
        ctx!.globalAlpha = m.alpha * (0.45 + intensity * 0.55);
        ctx!.beginPath();
        ctx!.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.restore();

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [rank, color, prefersReduced]);

  if (prefersReduced) return null;
  return <canvas ref={canvasRef} className="po-fut-atmosphere" aria-hidden="true" />;
}
