// Adapted from beui.dev/micro-interactions/confetti with Shadow DOM container support.
export interface ConfettiOptions {
  container?: HTMLElement | null;
  origin?: { x: number; y: number };
  count?: number;
  colors?: string[];
  angle?: number;
  spread?: number;
  power?: number;
  drag?: number;
  gravity?: number;
  lifeMs?: number;
}

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  gravity: number;
  rotation: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  sway: number;
  swaySpeed: number;
  swayWidth: number;
  width: number;
  height: number;
  round: boolean;
  color: string;
  born: number;
  life: number;
};

const ACCENTS = ['#f1c979', '#7cc8ff', '#be9bff', '#c1d4e5', '#d8a06d'];
const GRAVITY = 0.22;
const DRAG = 0.94;
const SPEED_MIN = 10;
const SPEED_RANGE = 8;
const STAGGER_MS = 70;
const FADE_MS = 600;

let canvas: HTMLCanvasElement | null = null;
let context: CanvasRenderingContext2D | null = null;
let pieces: Piece[] = [];
let frame = 0;
let last = 0;

function unmountCanvas() {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  pieces = [];
  window.removeEventListener('resize', resize);
  canvas?.remove();
  canvas = null;
  context = null;
}

function resize() {
  if (!canvas || !context) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function mountCanvas(container?: HTMLElement | null) {
  const target = container ?? document.body;
  if (canvas && canvas.parentElement === target) return;
  if (canvas) canvas.remove();
  canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '5',
  });
  target.appendChild(canvas);
  context = canvas.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
}

function tick(now: number) {
  const ctx = context;
  if (!ctx || !canvas?.isConnected) {
    unmountCanvas();
    return;
  }
  const step = Math.min(Math.max(0, (now - last) / (1000 / 60)), 3);
  last = Math.max(last, now);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  pieces = pieces.filter((piece) => {
    const age = now - piece.born;
    if (age < 0) return true;
    if (age > piece.life || piece.y > window.innerHeight + 40) return false;
    const drag = piece.drag ** step;
    piece.vx *= drag;
    piece.vy = piece.vy * drag + piece.gravity * step;
    piece.sway += piece.swaySpeed * step;
    piece.x += (piece.vx + Math.sin(piece.sway) * piece.swayWidth) * step;
    piece.y += piece.vy * step;
    piece.rotation += piece.spin * step;
    piece.flip += piece.flipSpeed * step;

    const fade = Math.min(1, (piece.life - age) / FADE_MS);
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rotation);
    ctx.scale(1, Math.cos(piece.flip));
    ctx.fillStyle = piece.color;
    if (piece.round) {
      ctx.beginPath();
      ctx.arc(0, 0, piece.width / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
    }
    ctx.restore();
    return true;
  });

  if (pieces.length) frame = requestAnimationFrame(tick);
  else unmountCanvas();
}

export function clearConfetti() {
  unmountCanvas();
}

export function confetti(options: ConfettiOptions = {}) {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const {
    container,
    origin = { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    count = 64,
    colors = ACCENTS,
    angle = 90,
    spread = 76,
    power = 1,
    drag = DRAG,
    gravity = GRAVITY,
    lifeMs = 1900,
  } = options;

  mountCanvas(container);
  if (!context) return;
  const now = performance.now();
  for (let index = 0; index < count; index++) {
    const direction = ((angle + (Math.random() - 0.5) * spread) * Math.PI) / 180;
    const speed = (SPEED_MIN + Math.random() * SPEED_RANGE) * power;
    const width = 4 + Math.random() * 5;
    pieces.push({
      x: origin.x + (Math.random() - 0.5) * 14,
      y: origin.y + (Math.random() - 0.5) * 14,
      vx: Math.cos(direction) * speed,
      vy: -Math.sin(direction) * speed,
      drag,
      gravity,
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.24,
      flip: Math.random() * Math.PI,
      flipSpeed: 0.06 + Math.random() * 0.1,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.05 + Math.random() * 0.06,
      swayWidth: 0.4 + Math.random() * 0.7,
      width,
      height: width * (1.3 + Math.random() * 0.6),
      round: Math.random() < 0.25,
      color: colors[index % colors.length],
      born: now + Math.random() * STAGGER_MS,
      life: lifeMs + Math.random() * 800,
    });
  }
  if (!frame) {
    last = now;
    frame = requestAnimationFrame(tick);
  }
}
