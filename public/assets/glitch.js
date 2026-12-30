"use strict";
// Efekt DIGITAL CORRUPTION w sekcji głównej: canvas w 1/2 rozdzielczości, 24 kl./s, pętla 9 s.
(() => {
  const hero = document.querySelector(".hero");
  const art = hero.querySelector(".art");
  const cv = document.createElement("canvas");
  cv.className = "glitch-cv";
  cv.setAttribute("aria-hidden", "true");
  art.after(cv);
  const g = cv.getContext("2d");
  const FPS = 24, LOOP = 9 * FPS, SCALE = 0.5;
  // Jedno krótkie (0,5 s) zakłócenie w pętli.
  const BURSTS = [[60, 72]];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const strength = 1;
  let frame = 0, last = 0, raf = 0, visible = true;

  const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  function resize() {
    cv.width = Math.max(1, Math.round(hero.clientWidth * SCALE));
    cv.height = Math.max(1, Math.round(hero.clientHeight * SCALE));
    draw();
  }

  // Poziomy wycinek grafiki przesunięty w bok (object-fit: cover).
  function slice(y, h, dx) {
    if (!art.complete || !art.naturalWidth) return;
    const bw = art.offsetWidth, bh = art.offsetHeight, bx = art.offsetLeft, by = art.offsetTop;
    const k = Math.max(bw / art.naturalWidth, bh / art.naturalHeight);
    const offX = (bw - art.naturalWidth * k) / 2;
    const top = Math.max(y / SCALE, by), bottom = Math.min((y + h) / SCALE, by + bh);
    if (bottom <= top) return;
    const skip = bw * 0.22; // lewy brzeg grafiki jest wygaszony maską
    g.drawImage(art, (skip - offX) / k, (top - by) / k, (bw - skip) / k, (bottom - top) / k,
      (bx + skip) * SCALE + dx, top * SCALE, (bw - skip) * SCALE, (bottom - top) * SCALE);
  }

  function draw() {
    const W = cv.width, H = cv.height, i = frame % LOOP;
    g.clearRect(0, 0, W, H);
    const burst = BURSTS.findIndex(([a, b]) => i >= a && i < b);
    const noise = rng(1000 + (i >> 1));

    // Tło: cienkie linie VHS i wędrujący pas CRT.
    for (let n = 0; n < 6 * strength; n++) {
      g.fillStyle = noise() < 0.8 ? `rgba(60,255,40,${0.12 + noise() * 0.22})` : "rgba(235,255,230,.2)";
      g.fillRect(noise() * W, noise() * H, 8 + noise() * W * 0.22, 1);
    }
    const roll = ((i % 72) / 72) * (H + 60) - 30;
    const band = g.createLinearGradient(0, roll, 0, roll + 30);
    band.addColorStop(0, "rgba(100,255,40,0)");
    band.addColorStop(0.5, `rgba(100,255,40,${0.07 * strength})`);
    band.addColorStop(1, "rgba(100,255,40,0)");
    g.fillStyle = band;
    g.fillRect(0, roll, W, 30);
    if (i % 53 < 3) {
      const r = rng(77 + Math.floor(i / 17));
      slice(r() * H, 4 + r() * 8, (r() - 0.5) * 10 * strength);
    }
    if (burst < 0) return;

    // Uderzenie: układ pasów stały przez cały błysk, pasy tylko się przesuwają.
    const [start, end] = BURSTS[burst];
    const age = i - start, fade = Math.min(1, (end - i) / 5);
    const r = rng(500 + burst);
    g.globalAlpha = fade;
    g.fillStyle = `rgba(0,0,0,${0.12 * strength})`;
    g.fillRect(0, 0, W, H);
    for (let n = 0; n < 5; n++) {
      const y = r() * H, h = 4 + r() * 12, dx = (r() - 0.5) * 34 * strength;
      slice(y, h, dx * (1 - age / (end - start)) + (noise() - 0.5) * 6);
    }
    for (let n = 0; n < Math.round(4 * strength); n++) {
      const w = W * (0.08 + r() * 0.16), h = 2 + r() * H * 0.016;
      const wide = hero.clientWidth > 860;
      const x = (wide ? W * (0.55 + r() * 0.4) : n % 2 ? W - w * 0.6 : -w * 0.4) + (n % 2 ? -1 : 1) * age;
      const y = (n + r() * 0.7) * (H / (4 * strength));
      g.globalAlpha = fade * 0.5 * Math.min(1, strength);
      g.fillStyle = "#19ff2e";
      g.fillRect(x, y, w, h);
      g.fillStyle = "#000";
      g.fillRect(x + noise() * w * 0.7, y + noise() * h, w * 0.3, 1);
      g.fillStyle = "rgba(0,255,230,.9)";
      g.fillRect(x - 5, y + h, w * 0.4, 1);
      g.fillStyle = "rgba(255,40,180,.6)";
      g.fillRect(x + 6, y - 1, w * 0.25, 1);
    }
    g.globalAlpha = fade;
    for (let n = 0; n < 16 * strength; n++) {
      g.fillStyle = ["#19ff2e", "#eaffe6", "#0a5c12", "#00ffd0"][(noise() * 4) | 0];
      g.fillRect((noise() * W) | 0, (((r() * 5) | 0) / 5) * H + noise() * 14, 2 + noise() * 10, 2);
    }
    g.globalAlpha = 1;
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (now - last < 1000 / FPS - 2) return;
    last = now;
    frame++;
    const i = frame % LOOP;
    hero.classList.toggle("glitching", BURSTS.some(([a]) => i >= a && i < a + 8));
    draw();
  }

  function update() {
    cancelAnimationFrame(raf);
    hero.classList.remove("glitching");
    if (reduced.matches) { frame = 0; draw(); return; }  // tylko nieruchome linie
    if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    else draw();
  }

  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(hero);
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", update);
  art.addEventListener("load", draw);
})();
