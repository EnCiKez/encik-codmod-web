"use strict";
const $$ = (selector) => document.querySelectorAll(selector);
const setText = (selector, value) => $$(selector).forEach((el) => { el.textContent = value; });

// Tylko bezpieczne schematy; pusta wartość = link wyłączony.
const safeUrl = (value) => (/^(https?:\/\/|mailto:|steam:\/\/connect\/)/i.test(value || "") ? value : "");

function setLink(name, url) {
  $$(`[data-link="${name}"]`).forEach((a) => {
    if (url) {
      a.href = url;
      a.removeAttribute("aria-disabled");
      a.removeAttribute("title");
      if (url.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; }
    } else {
      a.removeAttribute("href");
      a.setAttribute("aria-disabled", "true");
      a.title = "Do uzupełnienia";
    }
  });
}

function serverAddress(server) {
  const ip = String(server?.ip || "").trim();
  const port = Number(server?.port);
  return /^[a-z0-9.-]+$/i.test(ip) && Number.isInteger(port) && port > 0 && port < 65536 ? `${ip}:${port}` : "";
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

async function loadConfig() {
  let config = {};
  try {
    config = await (await fetch("config.json", { cache: "no-store" })).json();
  } catch (error) {
    console.error("Nie można wczytać config.json", error);
  }
  const links = config.links || {};
  const contact = config.contact || {};
  const address = serverAddress(config.server);
  const mail = contact.email ? `mailto:${contact.email}` : "";

  setLink("steamconnect", address && `steam://connect/${address}`);
  for (const name of ["bans", "shop", "rules"]) setLink(name, safeUrl(links[name]));
  for (const name of ["discord", "steam", "youtube"]) setLink(name, safeUrl(contact[name]));
  setLink("write", safeUrl(mail) || safeUrl(contact.discord));

  if (!address) return;
  setText("[data-ip]", address);
  const button = document.querySelector("[data-copy]");
  button.disabled = false;
  button.addEventListener("click", async () => {
    const ok = await copyText(address);
    setText("[data-copymsg]", ok ? "✓ Skopiowano!" : "Nie udało się, skopiuj ręcznie");
    setTimeout(() => setText("[data-copymsg]", ""), 2500);
  });
}

async function refreshStatus() {
  let data = null;
  try {
    const response = await fetch("api/status.php", { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (response.ok) data = await response.json();
  } catch { /* brak danych: pokazujemy kreski */ }

  const online = data?.online === true;
  const pill = document.querySelector(".pill");
  pill.classList.toggle("online", online);
  pill.classList.toggle("offline", data?.online === false);
  setText("[data-status]", online ? "Online" : data?.online === false ? "Offline" : "Status niedostępny");
  setText("[data-players]", online ? data.players : "—");
  setText("[data-max]", online ? data.max : "—");
  setText("[data-map]", online ? data.map : "—");
}

const burger = document.querySelector(".burger");
const nav = document.querySelector("#nav");
function toggleMenu(open) {
  nav.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", String(open));
}
burger.addEventListener("click", () => toggleMenu(!nav.classList.contains("open")));
nav.addEventListener("click", (event) => { if (event.target.closest("a")) toggleMenu(false); });

const spores = document.querySelector(".spores");
for (let i = 0; i < 16; i++) {
  const spore = document.createElement("i");
  spore.style.left = `${(i * 83 + 7) % 96}%`;
  spore.style.animationDelay = `${((i * 1.3) % 8).toFixed(1)}s`;
  spore.style.animationDuration = `${6 + (i % 4)}s`;
  spores.append(spore);
}
for (let i = 0; i < 14; i++) {
  const spore = document.createElement("i");
  spore.className = "small";
  spore.style.left = `${(i * 61 + 31) % 98}%`;
  spore.style.animationDelay = `${((i * 0.9) % 11).toFixed(1)}s`;
  spore.style.animationDuration = `${9 + (i % 5)}s`;
  spores.append(spore);
}

// Animacje dodatkowe; wyłączone przy prefers-reduced-motion.
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const onScroll = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  document.querySelector(".top").style.setProperty("--scroll", max > 0 ? scrollY / max : 0);
};
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Kafelki i nagłówki wjeżdżają przy pierwszym pojawieniu się na ekranie.
const reveal = new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach((entry, i) => {
    reveal.unobserve(entry.target);
    if (calm.matches) return;
    entry.target.animate(
      [{ opacity: 0, translate: "0 28px" }, { opacity: 1, translate: "0 0" }],
      { duration: 600, delay: i * 90, easing: "ease-out", fill: "backwards" }
    );
  });
});
$$(".c, .block > .title, .block > .lead").forEach((el) => reveal.observe(el));

// Poświata podąża za kursorem w kafelkach, grafika lekko reaguje na mysz.
$$(".c").forEach((card) => card.addEventListener("pointermove", (event) => {
  const box = card.getBoundingClientRect();
  card.style.setProperty("--mx", `${event.clientX - box.left}px`);
  card.style.setProperty("--my", `${event.clientY - box.top}px`);
}));
const hero = document.querySelector(".hero");
hero.addEventListener("pointermove", (event) => {
  if (calm.matches || event.pointerType !== "mouse" || innerWidth <= 860) return;
  const art = hero.querySelector(".art");
  art.style.setProperty("--px", `${(0.5 - event.clientX / innerWidth) * 16}px`);
  art.style.setProperty("--py", `${(0.5 - event.clientY / innerHeight) * 10}px`);
});

setText("[data-year]", new Date().getFullYear());
loadConfig();
refreshStatus();
setInterval(() => { if (!document.hidden) refreshStatus(); }, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshStatus(); });
