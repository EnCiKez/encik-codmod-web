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

setText("[data-year]", new Date().getFullYear());
loadConfig();
refreshStatus();
setInterval(() => { if (!document.hidden) refreshStatus(); }, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshStatus(); });
