/** Particles that gather into a word, scatter from the pointer and return. */
const SHAPE_TEXT = 'MNI Assist'; // change this to form a different word
const GATHER_PULL = 0.0015; // lower = slower opening gather

export function startParticles(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  const hero = canvas.parentElement;
  if (!ctx || !hero) return () => {};

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const colors = ['#60a5fa', '#22d3ee', '#34d399'];
  type Dot = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; c: string };
  let dots: Dot[] = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let age = 0;
  const mouse = { x: -999, y: -999 };

  const build = () => {
    width = hero.clientWidth;
    height = hero.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    // Draw the word off screen, then read which pixels are filled.
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const pen = off.getContext('2d', { willReadFrequently: true })!;
    // Fit the words to the screen: one line when there is room, two on phones.
    const lines = width < 600 ? SHAPE_TEXT.split(' ') : [SHAPE_TEXT];
    pen.font = '900 100px system-ui, sans-serif';
    const longest = Math.max(...lines.map((line) => pen.measureText(line).width));
    const size = Math.min(((width * 0.9) / longest) * 100, (height * 0.8) / lines.length);
    pen.font = `900 ${size}px system-ui, sans-serif`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    lines.forEach((line, n) =>
      pen.fillText(line, width / 2, height / 2 + (n - (lines.length - 1) / 2) * size),
    );
    const data = pen.getImageData(0, 0, width, height).data;

    const gap = width > 900 ? 5 : 4;
    const old = dots;
    dots = [];
    for (let y = 0; y < height; y += gap) {
      for (let x = 0; x < width; x += gap) {
        if (data[(y * width + x) * 4 + 3] < 128) continue;
        const from = old[dots.length];
        dots.push({
          x: still ? x : (from?.x ?? Math.random() * width),
          y: still ? y : (from?.y ?? Math.random() * height),
          vx: 0,
          vy: 0,
          tx: x,
          ty: y,
          c: colors[Math.floor((x / width) * 12) % colors.length],
        });
      }
    }
  };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    // Gentle at first, then firmer so the hover response stays quick.
    if (dots.length) age++;
    const t = Math.min(age / 300, 1);
    const pull = GATHER_PULL + (0.02 - GATHER_PULL) * t * t;
    const damping = 0.92 - 0.06 * t;
    for (const d of dots) {
      const dx = d.x - mouse.x;
      const dy = d.y - mouse.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 90) {
        const push = ((90 - dist) / 90) * 5;
        d.vx += (dx / dist) * push;
        d.vy += (dy / dist) * push;
      }
      // Spring back to the home position, with damping.
      d.vx = (d.vx + (d.tx - d.x) * pull) * damping;
      d.vy = (d.vy + (d.ty - d.y) * pull) * damping;
      d.x += d.vx;
      d.y += d.vy;
      ctx.fillStyle = d.c;
      ctx.fillRect(d.x, d.y, 2.6, 2.6);
    }
    if (!still) frame = requestAnimationFrame(draw);
  };

  const move = (e: PointerEvent) => {
    if (still) return;
    const box = canvas.getBoundingClientRect();
    mouse.x = e.clientX - box.left;
    mouse.y = e.clientY - box.top;
  };
  const leave = () => {
    mouse.x = mouse.y = -999;
  };
  const resize = () => {
    cancelAnimationFrame(frame);
    build();
    draw();
  };

  hero.addEventListener('pointermove', move);
  hero.addEventListener('pointerdown', move);
  hero.addEventListener('pointerleave', leave);
  hero.addEventListener('pointerup', leave);
  hero.addEventListener('pointercancel', leave);
  window.addEventListener('resize', resize);
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      resize();
    },
    { threshold: 0.4 },
  );
  seen.observe(hero);

  return () => {
    seen.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    hero.removeEventListener('pointermove', move);
    hero.removeEventListener('pointerdown', move);
    hero.removeEventListener('pointerleave', leave);
    hero.removeEventListener('pointerup', leave);
    hero.removeEventListener('pointercancel', leave);
  };
}
