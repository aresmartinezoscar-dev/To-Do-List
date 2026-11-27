import { firebaseConfig, USERNAME_DOMAIN, DEFAULT_LISTS, STARTER_TASKS, LIST_COLORS } from "./config.js";
import { createBackend } from "./store.js";

const APP_VERSION = "1.0.0";

// ------------------------------------------------------------------ utilidades
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const newId = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : Date.now().toString(36) + Math.random().toString(36).slice(2)).slice(0, 20);
const pad = (n) => String(n).padStart(2, "0");
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const LS = {
  get(k, d) { try { const v = localStorage.getItem("hecho." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("hecho." + k, JSON.stringify(v)); } catch {} },
};

const I = {
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.4 4.4L19 7.3"/></svg>',
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4.5M5 4.5h11.5l-2.2 4 2.2 4H5"/></svg>',
  grip: '<svg viewBox="0 0 24 24" aria-hidden="true" class="fill"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h8"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7"/></svg>',
  logout: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/></svg>',
  upload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5V4.5M7.5 9L12 4.5 16.5 9M5 19.5h14"/></svg>',
  arrowBack: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6l-6 6 6 6M4 12h16"/></svg>',
};

let logoN = 0;
const logo = () => { const g = "lg" + ++logoN; return `<svg class="logo" viewBox="0 0 512 512" aria-hidden="true">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5A4FF0"/><stop offset="1" stop-color="#2D2A9C"/></linearGradient></defs>
  <rect width="512" height="512" rx="116" fill="url(#${g})"/>
  <path class="logo-hl" d="M112 318 L398 232" stroke="#FFD84D" stroke-width="70" stroke-linecap="round"/>
  <path class="logo-check" d="M152 262 L228 338 L372 168" fill="none" stroke="#fff" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`; };

const EMOJIS = ["📋", "🕊️", "🚀", "📦", "🏠", "💪", "📚", "🙏", "💼", "🛒", "🎯", "💡", "❤️", "🌱", "✈️", "🎨", "💰", "🧘"];

// ------------------------------------------------------------------ estado
const S = {
  backend: null,
  user: null,
  lists: [],
  tasks: [],
  loaded: false,
  view: LS.get("view", "today"),
  dragging: false,
  dirty: false,
  flag: false,
  loginMode: "in",
  sheet: null,
  undo: null,
  toastTimer: null,
  lastDay: todayStr(),
};
const justDone = new Set();
let flashId = null;
let sortables = [];

const listById = (id) => S.lists.find((l) => l.id === id);
const taskById = (id) => S.tasks.find((t) => t.id === id);
const sortedLists = () => [...S.lists].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt ?? 0) - (b.createdAt ?? 0));
const inToday = (t) => !!t.todayDate && (t.todayDate === todayStr() || !t.done);
const carried = (t) => !!t.todayDate && t.todayDate < todayStr() && !t.done;
const pendingIn = (listId) => S.tasks.filter((t) => t.catId === listId && !t.done).length;

function maxOf(field, pred) {
  let m = 0;
  for (const t of S.tasks) if (pred(t) && (t[field] ?? 0) > m) m = t[field] ?? 0;
  return m;
}

function write(ops) {
  if (!ops.length) return Promise.resolve();
  return S.backend.write(S.user.uid, ops).catch((err) => {
    console.error(err);
    toast("No se ha podido guardar. Revisa la conexión.");
  });
}
const upd = (id, data, col = "tasks") => ({ op: "update", col, id, data });

// ------------------------------------------------------------------ tema
function applyTheme(pref) {
  const dark = pref === "dark" || (pref === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("#meta-theme")?.setAttribute("content", dark ? "#161936" : "#F2F3F9");
}
function setTheme(pref) {
  LS.set("theme", pref);
  applyTheme(pref);
}
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => applyTheme(LS.get("theme", "light")));

// ------------------------------------------------------------------ arranque
async function boot() {
  applyTheme(LS.get("theme", "light"));
  try {
    S.backend = await createBackend(firebaseConfig, USERNAME_DOMAIN);
  } catch (err) {
    console.error(err);
    $("#app").innerHTML = `<div class="fatal"><div class="logo-wrap">${logo()}</div><h1>No se ha podido cargar</h1><p>Comprueba tu conexión a internet y vuelve a abrir la app.</p><button class="btn-primary" onclick="location.reload()">Reintentar</button></div>`;
    return;
  }
  S.backend.onAuth((user) => {
    if (user) {
      S.user = user;
      S.loaded = false;
      LS.set("lastUser", user.username);
      renderShell();
      S.backend.subscribe(user.uid, onData, (err) => {
        console.error(err);
        toast(err?.code === "permission-denied" ? "Sin permiso en Firestore: revisa las reglas." : "Error al leer tus datos.");
      });
      seedIfNeeded(user);
    } else {
      S.user = null;
      S.lists = [];
      S.tasks = [];
      renderLogin();
    }
  });

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && S.user && S.lastDay !== todayStr()) { S.lastDay = todayStr(); render(); }
  });
}

function onData({ lists, tasks }) {
  S.lists = lists;
  S.tasks = tasks;
  S.loaded = true;
  if (S.view !== "today" && !listById(S.view)) S.view = "today";
  render();
  S.sheet?.refresh?.();
}

async function seedIfNeeded(user) {
  let seeded;
  try { seeded = await S.backend.isSeeded(user.uid); } catch { return; }
  if (seeded) return;
  const now = Date.now();
  const ops = [];
  const keyToId = {};
  DEFAULT_LISTS.forEach((l, i) => {
    const id = newId();
    keyToId[l.key] = id;
    ops.push({ op: "set", col: "lists", id, data: { name: l.name, emoji: l.emoji, color: l.color, key: l.key, order: (i + 1) * 1000, createdAt: now } });
  });
  const starters = STARTER_TASKS[user.username] ?? STARTER_TASKS["*"] ?? [];
  const counters = {};
  let todayOrd = 0;
  starters.forEach((s, i) => {
    const catId = keyToId[s.list] ?? keyToId[DEFAULT_LISTS[0]?.key];
    if (!catId) return;
    const k = catId + (s.urgent ? "u" : "n");
    counters[k] = (counters[k] || 0) + 1000;
    ops.push({
      op: "set", col: "tasks", id: newId(),
      data: {
        title: s.title, notes: s.notes || "", catId, urgent: !!s.urgent, done: false, doneAt: null,
        order: counters[k], todayDate: s.today ? todayStr() : null, todayOrder: s.today ? (todayOrd += 1000) : 0, createdAt: now + i,
      },
    });
  });
  await write(ops);
  try { await S.backend.markSeeded(user.uid, user.username); } catch {}
}

// ------------------------------------------------------------------ login
function renderLogin() {
  const signUp = S.loginMode === "up";
  const local = S.backend.mode === "local";
  $("#app").innerHTML = `
  <div class="login">
    <div class="login-card">
      <div class="logo-wrap">${logo()}</div>
      <h1 class="wordmark">Hecho<span>.</span></h1>
      <p class="login-sub">${signUp ? "Elige un nombre de usuario y una contraseña para tus listas." : "Lo que quieres hacer, en un solo sitio."}</p>
      <form id="login-form" novalidate>
        <label class="field">
          <span>Usuario</span>
          <input class="input" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(LS.get("lastUser", ""))}" placeholder="p. ej. marta" required>
        </label>
        <label class="field">
          <span>Contraseña</span>
          <input class="input" type="password" name="password" autocomplete="${signUp ? "new-password" : "current-password"}" placeholder="${signUp ? "Mínimo 6 caracteres" : ""}" required>
        </label>
        <p class="form-error" role="alert" hidden></p>
        <button class="btn-primary btn-block" type="submit">${signUp ? "Crear cuenta" : "Entrar"}</button>
      </form>
      <p class="login-switch">${signUp ? "¿Ya tienes cuenta?" : "¿Primera vez?"} <button class="link" data-act="login-switch">${signUp ? "Entrar" : "Crear cuenta"}</button></p>
      ${local ? `<p class="demo-note">Tus listas se guardan en este dispositivo. Cada persona crea su usuario en su propio móvil.</p>` : ""}
    </div>
  </div>`;
  const form = $("#login-form");
  const first = form.username.value ? form.password : form.username;
  if (matchMedia("(min-width: 700px)").matches) first.focus();
  form.addEventListener("submit", onLogin);
}

const AUTH_ERRORS = {
  "auth/invalid-credential": "Usuario o contraseña incorrectos.",
  "auth/wrong-password": "Usuario o contraseña incorrectos.",
  "auth/user-not-found": "Ese usuario no existe. ¿Quieres crear la cuenta?",
  "auth/invalid-email": "Ese nombre de usuario no es válido.",
  "auth/email-already-in-use": "Ese usuario ya existe. Elige otro o entra con él.",
  "auth/weak-password": "La contraseña necesita al menos 6 caracteres.",
  "auth/network-request-failed": "Sin conexión. Revisa internet y vuelve a intentarlo.",
  "auth/too-many-requests": "Demasiados intentos. Espera un momento y vuelve a probar.",
  "auth/operation-not-allowed": "Activa «Correo electrónico/contraseña» en Firebase Authentication.",
  "auth/configuration-not-found": "Activa Authentication en tu proyecto de Firebase.",
};

async function onLogin(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const err = $(".form-error", form);
  const username = form.username.value.trim().toLowerCase();
  const password = form.password.value;
  const fail = (msg) => { err.textContent = msg; err.hidden = false; };
  if (!/^[a-z0-9._-]{3,24}$/.test(username)) return fail("El usuario debe tener de 3 a 24 caracteres: letras sin tildes, números, punto, guion o guion bajo.");
  if (password.length < 6) return fail("La contraseña necesita al menos 6 caracteres.");
  const btn = $("button[type=submit]", form);
  btn.disabled = true;
  btn.classList.add("loading");
  err.hidden = true;
  try {
    if (S.loginMode === "up") await S.backend.signUp(username, password);
    else await S.backend.signIn(username, password);
  } catch (ex) {
    console.error(ex);
    fail((S.backend.mode === "local" && ex.code === "auth/user-not-found" ? "Ese usuario no existe en este dispositivo. Toca «Crear cuenta» para crearlo." : AUTH_ERRORS[ex.code]) || `No se ha podido entrar (${ex.code || ex.message}).`);
    btn.disabled = false;
    btn.classList.remove("loading");
  }
}

// ------------------------------------------------------------------ esqueleto
function renderShell() {
  $("#app").innerHTML = `
  <div class="shell">
    <aside class="sidebar">
      <div class="brand">${logo()}<span class="wordmark sm">Hecho<span>.</span></span></div>
      <nav class="side-nav" id="side-nav" aria-label="Listas"></nav>
      <div class="side-foot">
        <button class="side-btn" data-act="theme-toggle">${I.moon}<span>Cambiar tema</span></button>
        <button class="side-btn" data-act="settings">${I.sliders}<span>Ajustes</span></button>
      </div>
    </aside>
    <header class="topbar">
      <div class="topbar-row">
        <div class="brand">${logo()}<span class="wordmark sm">Hecho<span>.</span></span></div>
        <div class="topbar-actions">
          <button class="icon-btn" data-act="theme-toggle" aria-label="Cambiar tema" id="theme-btn"></button>
          <button class="icon-btn" data-act="settings" aria-label="Ajustes">${I.sliders}</button>
        </div>
      </div>
      <nav class="tabs" id="tabs" aria-label="Listas"></nav>
    </header>
    <main class="main">
      <div class="view" id="view"></div>
      <div class="composer-dock" id="composer-dock">
        <form class="composer" id="composer" autocomplete="off">
          <label class="composer-cat" id="composer-cat" hidden>
            <span class="cc-dot"></span><span class="cc-name"></span>${I.chevron}
            <select id="composer-cat-select" aria-label="Lista para la nueva tarea"></select>
          </label>
          <input id="composer-input" class="composer-input" placeholder="Añadir tarea" enterkeyhint="done" maxlength="300" aria-label="Nueva tarea">
          <button type="button" class="flag-btn" data-act="flag" aria-pressed="false" aria-label="Marcar como prioritaria" title="Prioritaria">${I.flag}</button>
          <button type="submit" class="add-btn" aria-label="Añadir">${I.plus}</button>
        </form>
      </div>
    </main>
  </div>`;
  const form = $("#composer");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#composer-input");
    const title = input.value.trim();
    if (!title) { input.focus(); return; }
    addTasks([title]);
    input.value = "";
  });
  $("#composer-input").addEventListener("paste", (e) => {
    const text = e.clipboardData?.getData("text") || "";
    if (!/\n/.test(text.trim())) return;
    e.preventDefault();
    const titles = text.split(/\r?\n/).map((l) => l.replace(/^\s*([-*•·]|\[\s?[xX ]?\]|\d+[.)])\s*/, "").trim()).filter(Boolean);
    addTasks(titles);
    toast(`${plural(titles.length, "tarea añadida", "tareas añadidas")}`);
  });
  $("#composer-cat-select").addEventListener("change", (e) => {
    LS.set("composerCat", e.target.value);
    renderComposer();
  });
  setupKeyboardDock();
  render();
}

// Mantiene la barra de añadir pegada encima del teclado en iPhone.
function setupKeyboardDock() {
  const vv = window.visualViewport;
  if (!vv) return;
  const dock = () => {
    const el = $("#composer-dock");
    if (!el) return;
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    el.style.transform = kb > 60 ? `translateY(${-kb}px)` : "";
    document.body.classList.toggle("kb-open", kb > 60);
  };
  vv.addEventListener("resize", dock);
  vv.addEventListener("scroll", dock);
}

function render() {
  if (!S.user || !$("#view")) return;
  if (S.dragging) { S.dirty = true; return; }
  try {
    renderNav();
    renderView();
    renderComposer();
  } catch (err) {
    console.error(err);
  }
}

function navItems() {
  return [
    { id: "today", name: "Hoy", color: "var(--accent)", count: S.tasks.filter((t) => inToday(t) && !t.done).length, today: true },
    ...sortedLists().map((l) => ({ id: l.id, name: l.name, emoji: l.emoji, color: l.color, count: pendingIn(l.id) })),
  ];
}

function renderNav() {
  const items = navItems();
  $("#tabs").innerHTML = items.map((it) => `
    <button class="tab ${S.view === it.id ? "active" : ""}" data-act="view" data-view="${it.id}" style="--c:${it.color}" ${S.view === it.id ? 'aria-current="page"' : ""}>
      ${it.today ? `<span class="tab-icon">${I.sun}</span>` : `<span class="tab-emoji">${esc(it.emoji)}</span>`}
      <span class="tab-name">${esc(it.name)}</span>${it.count ? `<span class="tab-count">${it.count}</span>` : ""}
    </button>`).join("") + `<button class="tab tab-add" data-act="new-list" aria-label="Nueva lista">${I.plus}</button>`;

  $("#side-nav").innerHTML = items.map((it) => `
    <button class="nav-item ${S.view === it.id ? "active" : ""}" data-act="view" data-view="${it.id}" style="--c:${it.color}" ${S.view === it.id ? 'aria-current="page"' : ""}>
      <span class="nav-mark">${it.today ? I.sun : esc(it.emoji)}</span>
      <span class="nav-name">${esc(it.name)}</span>
      ${it.count ? `<span class="nav-count">${it.count}</span>` : ""}
    </button>${it.today ? '<div class="nav-sep">Listas</div>' : ""}`).join("") +
    `<button class="nav-item nav-add" data-act="new-list"><span class="nav-mark">${I.plus}</span><span class="nav-name">Nueva lista</span></button>`;

  const dark = document.documentElement.dataset.theme === "dark";
  $("#theme-btn").innerHTML = dark ? I.sun : I.moon;
  $$('[data-act="theme-toggle"] span').forEach((s) => (s.textContent = dark ? "Tema claro" : "Tema oscuro"));
  $$('.side-btn[data-act="theme-toggle"] svg').forEach((s) => (s.outerHTML = dark ? I.sun : I.moon));
}

// ------------------------------------------------------------------ vistas
function viewTasks(view) {
  const today = view === "today";
  const field = today ? "todayOrder" : "order";
  const all = S.tasks.filter((t) => (today ? inToday(t) : t.catId === view));
  const byOrder = (a, b) => (a[field] ?? 0) - (b[field] ?? 0) || (a.createdAt ?? 0) - (b.createdAt ?? 0);
  return {
    urgent: all.filter((t) => !t.done && t.urgent).sort(byOrder),
    normal: all.filter((t) => !t.done && !t.urgent).sort(byOrder),
    done: all.filter((t) => t.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0)),
  };
}

function taskHTML(t, isToday) {
  const list = listById(t.catId);
  const color = list?.color || "#8A8FA8";
  const meta = [];
  if (isToday && list) meta.push(`<span class="cat-chip" style="--c:${color}">${esc(list.emoji)} ${esc(list.name)}</span>`);
  if (isToday && carried(t)) meta.push(`<span class="carry">De otro día</span>`);
  if (t.notes) meta.push(`<span class="has-notes" title="Tiene notas">${I.note}</span>`);
  const on = inToday(t);
  return `
  <li class="task ${t.done ? "is-done" : ""} ${justDone.has(t.id) ? "just-done" : ""}" data-id="${t.id}" style="--c:${color}">
    <button class="check" data-act="toggle" aria-label="${t.done ? "Marcar como pendiente" : "Marcar como hecha"}">${I.check}</button>
    <div class="task-main" data-act="edit" role="button" tabindex="0">
      <span class="task-title">${esc(t.title)}</span>
      ${meta.length ? `<span class="task-meta">${meta.join("")}</span>` : ""}
    </div>
    ${t.done ? "" : `
    <button class="sun-btn ${on ? "on" : ""}" data-act="today" aria-pressed="${on}" aria-label="${on ? "Quitar de Hoy" : "Añadir a Hoy"}" title="${on ? "Quitar de Hoy" : "Añadir a Hoy"}">${I.sun}</button>
    <span class="handle" aria-hidden="true" title="Arrastrar">${I.grip}</span>`}
  </li>`;
}

function boxHTML(kind, tasks, isToday) {
  const titles = { urgent: "Prioritarias", normal: "El resto" };
  const hints = { urgent: "Arrastra aquí lo más urgente", normal: "Nada más por aquí" };
  return `
  <section class="box box-${kind} ${tasks.length ? "" : "is-empty"}">
    <header class="box-head"><span class="box-title">${titles[kind]}</span>${tasks.length ? `<span class="box-count">${tasks.length}</span>` : ""}</header>
    <ul class="tasklist" data-zone="${kind}" data-hint="${hints[kind]}">${tasks.map((t) => taskHTML(t, isToday)).join("")}</ul>
  </section>`;
}

function renderView() {
  const view = S.view;
  const isToday = view === "today";
  const list = isToday ? null : listById(view);
  if (!isToday && !list) {
    if (S.loaded) { S.view = "today"; return renderView(); }
    $("#view").innerHTML = `<div class="view-head"><div class="vh-text"><h1 class="view-title">&nbsp;</h1></div></div><div class="skeleton"><div></div><div></div><div></div></div>`;
    return;
  }
  const { urgent, normal, done } = viewTasks(view);
  const total = urgent.length + normal.length + done.length;
  const pending = urgent.length + normal.length;
  const collapsed = LS.get("collapsed", {})[view];

  let head;
  if (isToday) {
    const date = cap(new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" }).format(new Date()));
    const p = total ? done.length / total : 0;
    head = `
    <div class="view-head">
      <div class="vh-text">
        <h1 class="view-title">Hoy</h1>
        <p class="view-sub">${date}</p>
      </div>
      ${total ? `<div class="ring" style="--p:${p}" role="img" aria-label="${done.length} de ${total} hechas"><span>${done.length}/${total}</span></div>` : ""}
    </div>
    ${total ? `<button class="pill-btn" data-act="pick">${I.sun}<span>Traer de mis listas</span></button>` : ""}`;
  } else {
    head = `
    <div class="view-head">
      <div class="vh-text">
        <h1 class="view-title"><span class="vt-emoji" style="--c:${list.color}">${esc(list.emoji)}</span>${esc(list.name)}</h1>
        <p class="view-sub">${pending ? plural(pending, "pendiente", "pendientes") : "Sin pendientes"}${done.length ? `, ${plural(done.length, "hecha", "hechas")}` : ""}</p>
      </div>
      <button class="icon-btn soft" data-act="edit-list" data-id="${list.id}" aria-label="Editar lista">${I.pencil}</button>
    </div>`;
  }

  let body = "";
  if (!S.loaded) {
    body = `<div class="skeleton"><div></div><div></div><div></div></div>`;
  } else if (!pending && !done.length) {
    body = isToday
      ? `<div class="empty">
          <div class="empty-mark">${I.sun}</div>
          <h2>¿Qué quieres hacer hoy?</h2>
          <p>Trae tareas de tus listas o escribe una nueva abajo.</p>
          <button class="btn-primary" data-act="pick">${I.sun}<span>Traer de mis listas</span></button>
        </div>`
      : `<div class="empty">
          <div class="empty-mark" style="--c:${list.color}">${esc(list.emoji)}</div>
          <h2>${esc(list.name)} está vacía</h2>
          <p>Escribe abajo para añadir la primera tarea.</p>
        </div>`;
  } else {
    if (!pending) {
      body += `<div class="all-done"><span class="ad-mark">${I.check}</span><div><b>Todo hecho</b><span>${isToday ? "Has terminado lo de hoy." : "No queda nada pendiente aquí."}</span></div></div>`;
    } else {
      body += boxHTML("urgent", urgent, isToday) + boxHTML("normal", normal, isToday);
    }
    if (done.length) {
      body += `
      <div class="done-sep">
        <button class="done-toggle ${collapsed ? "collapsed" : ""}" data-act="collapse" aria-expanded="${!collapsed}">${I.chevron}<span>Hechas</span><span class="box-count">${done.length}</span></button>
        ${isToday ? "" : `<button class="link subtle" data-act="clear-done">Borrar hechas</button>`}
      </div>
      ${collapsed ? "" : `<section class="box box-done"><ul class="tasklist done">${done.map((t) => taskHTML(t, isToday)).join("")}</ul></section>`}`;
    }
  }

  const v = $("#view");
  v.innerHTML = head + `<div class="boxes">${body}</div>`;
  v.dataset.view = isToday ? "today" : "list";
  initSortables();

  if (flashId) {
    const el = $(`.task[data-id="${flashId}"]`, v);
    flashId = null;
    if (el) {
      el.classList.add("flash");
      el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }
}

function renderComposer() {
  const isToday = S.view === "today";
  const lists = sortedLists();
  const label = $("#composer-cat");
  const input = $("#composer-input");
  if (isToday) {
    let catId = LS.get("composerCat", null);
    if (!listById(catId)) catId = lists[0]?.id;
    const l = listById(catId);
    label.hidden = !l;
    if (l) {
      label.style.setProperty("--c", l.color);
      $(".cc-name", label).textContent = l.emoji + " " + l.name;
      $("#composer-cat-select").innerHTML = lists.map((x) => `<option value="${x.id}" ${x.id === catId ? "selected" : ""}>${esc(x.emoji)} ${esc(x.name)}</option>`).join("");
    }
    input.placeholder = "Añadir para hoy";
  } else {
    label.hidden = true;
    input.placeholder = `Añadir a ${listById(S.view)?.name ?? "la lista"}`;
  }
  const f = $(".flag-btn");
  f.classList.toggle("on", S.flag);
  f.setAttribute("aria-pressed", String(S.flag));
  $("#composer-dock").hidden = !lists.length && isToday && S.loaded;
}

function composerCatId() {
  if (S.view !== "today") return S.view;
  const c = LS.get("composerCat", null);
  return listById(c) ? c : sortedLists()[0]?.id;
}

// ------------------------------------------------------------------ arrastrar
function initSortables() {
  sortables.forEach((s) => s.destroy());
  sortables = [];
  if (!window.Sortable) return;
  $$("#view .tasklist[data-zone]").forEach((ul) => {
    sortables.push(new Sortable(ul, {
      group: "tasks",
      handle: ".handle",
      draggable: ".task",
      animation: 180,
      forceFallback: true,
      fallbackTolerance: 3,
      emptyInsertThreshold: 30,
      ghostClass: "task-ghost",
      chosenClass: "task-chosen",
      fallbackClass: "task-floating",
      scroll: true,
      bubbleScroll: true,
      scrollSensitivity: 90,
      onStart() {
        S.dragging = true;
        document.body.classList.add("is-dragging");
      },
      onEnd() {
        document.body.classList.remove("is-dragging");
        S.dragging = false;
        const changed = persistOrder();
        if (!changed || S.dirty) { S.dirty = false; render(); }
      },
    }));
  });
}

function persistOrder() {
  const field = S.view === "today" ? "todayOrder" : "order";
  const ops = [];
  $$("#view .tasklist[data-zone]").forEach((ul) => {
    const urgent = ul.dataset.zone === "urgent";
    [...ul.children].forEach((li, i) => {
      const t = taskById(li.dataset.id);
      if (!t) return;
      const ord = (i + 1) * 1000;
      const patch = {};
      if (t[field] !== ord) patch[field] = ord;
      if (!!t.urgent !== urgent) patch.urgent = urgent;
      if (Object.keys(patch).length) ops.push(upd(t.id, patch));
    });
  });
  write(ops);
  return ops.length > 0;
}

// ------------------------------------------------------------------ acciones con tareas
function addTasks(titles) {
  const isToday = S.view === "today";
  const catId = composerCatId();
  if (!catId) { toast("Crea una lista primero."); return; }
  const urgent = S.flag;
  let ord = maxOf("order", (t) => t.catId === catId && !t.done && !!t.urgent === urgent);
  let tord = maxOf("todayOrder", (t) => inToday(t) && !t.done && !!t.urgent === urgent);
  const now = Date.now();
  const ops = titles.map((title, i) => ({
    op: "set", col: "tasks", id: newId(),
    data: {
      title: title.slice(0, 300), notes: "", catId, urgent, done: false, doneAt: null,
      order: (ord += 1000), todayDate: isToday ? todayStr() : null, todayOrder: isToday ? (tord += 1000) : 0, createdAt: now + i,
    },
  }));
  flashId = ops[ops.length - 1].id;
  S.flag = false;
  write(ops);
  renderComposer();
}

async function toggleTask(id, li) {
  const t = taskById(id);
  if (!t) return;
  if (!t.done) {
    li?.classList.add("checking");
    await sleep(420);
    const patch = { done: true, doneAt: Date.now() };
    if (t.todayDate && t.todayDate !== todayStr()) patch.todayDate = todayStr();
    justDone.add(id);
    setTimeout(() => justDone.delete(id), 1500);
    const before = { done: false, doneAt: null, todayDate: t.todayDate ?? null };
    write([upd(id, patch)]);
    toast("Hecha", () => write([upd(id, before)]));
  } else {
    const ord = maxOf("order", (x) => x.catId === t.catId && !x.done && !!x.urgent === !!t.urgent) + 1000;
    const tord = maxOf("todayOrder", (x) => inToday(x) && !x.done && !!x.urgent === !!t.urgent) + 1000;
    write([upd(id, { done: false, doneAt: null, order: ord, todayOrder: tord })]);
  }
}

function toggleToday(id, silent) {
  const t = taskById(id);
  if (!t) return;
  if (inToday(t)) {
    const prev = t.todayDate;
    write([upd(id, { todayDate: null })]);
    if (!silent) toast("Quitada de Hoy", () => write([upd(id, { todayDate: prev })]));
  } else {
    const tord = maxOf("todayOrder", (x) => inToday(x) && !x.done && !!x.urgent === !!t.urgent) + 1000;
    write([upd(id, { todayDate: todayStr(), todayOrder: tord })]);
    if (!silent) toast("Añadida a Hoy");
  }
}

function deleteTask(id) {
  const t = taskById(id);
  if (!t) return;
  const { id: _, ...data } = t;
  write([{ op: "delete", col: "tasks", id }]);
  toast("Tarea eliminada", () => write([{ op: "set", col: "tasks", id, data }]));
}

// ------------------------------------------------------------------ hojas (modales)
function openSheet({ title, body, onMount, refresh, back }) {
  const root = $("#sheet-root");
  clearTimeout(S.sheetTimer);
  root.innerHTML = `
    <div class="sheet-backdrop" data-act="sheet-close"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-grab" aria-hidden="true"></div>
      <header class="sheet-head">
        ${back ? `<button class="icon-btn" data-act="sheet-back" aria-label="Volver">${I.arrowBack}</button>` : ""}
        <h2>${esc(title)}</h2>
        <button class="icon-btn" data-act="sheet-close" aria-label="Cerrar">${I.x}</button>
      </header>
      <div class="sheet-body">${body}</div>
    </div>`;
  root.hidden = false;
  S.sheet = { refresh, back };
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("show")));
  onMount?.($(".sheet", root));
}

function closeSheet() {
  const root = $("#sheet-root");
  if (root.hidden) return;
  root.classList.remove("show");
  S.sheet = null;
  S.sheetTimer = setTimeout(() => { root.hidden = true; root.innerHTML = ""; }, 260);
}

function openTaskEditor(id) {
  const t = taskById(id);
  if (!t) return;
  const lists = sortedLists();
  openSheet({
    title: "Editar tarea",
    body: `
    <form id="task-form" class="form">
      <textarea name="title" class="input title-input" rows="2" maxlength="300" required aria-label="Tarea">${esc(t.title)}</textarea>
      <label class="field"><span>Notas</span>
        <textarea name="notes" class="input" rows="3" placeholder="Detalles, pasos, enlaces…">${esc(t.notes || "")}</textarea>
      </label>
      <div class="field"><span>Lista</span>
        <div class="chips">${lists.map((l) => `
          <label class="chip" style="--c:${l.color}"><input type="radio" name="catId" value="${l.id}" ${l.id === t.catId ? "checked" : ""}><span>${esc(l.emoji)} ${esc(l.name)}</span></label>`).join("")}
        </div>
      </div>
      <div class="switches">
        <label class="switch-row"><span><b>Prioritaria</b><small>Va a la caja roja, arriba del todo</small></span><input type="checkbox" class="switch" name="urgent" ${t.urgent ? "checked" : ""}></label>
        <label class="switch-row"><span><b>Para hoy</b><small>También aparece en Hoy</small></span><input type="checkbox" class="switch" name="today" ${inToday(t) ? "checked" : ""}></label>
        <label class="switch-row"><span><b>Hecha</b><small>Tachada y al final de la lista</small></span><input type="checkbox" class="switch" name="done" ${t.done ? "checked" : ""}></label>
      </div>
      <div class="sheet-actions">
        <button type="button" class="btn-ghost danger" data-act="task-delete" data-id="${t.id}">${I.trash}<span>Eliminar</span></button>
        <button type="submit" class="btn-primary">Guardar</button>
      </div>
    </form>`,
    onMount(sheet) {
      const form = $("#task-form", sheet);
      autosize(form.title);
      form.title.addEventListener("input", () => autosize(form.title));
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const cur = taskById(id);
        if (!cur) return closeSheet();
        const title = form.title.value.trim().replace(/\s*\n\s*/g, " ");
        if (!title) { form.title.focus(); return; }
        const catId = form.catId.value || cur.catId;
        const urgent = form.urgent.checked;
        const today = form.today.checked;
        const done = form.done.checked;
        const patch = { title, notes: form.notes.value.trim() };
        if (catId !== cur.catId || urgent !== !!cur.urgent || (!done && cur.done)) {
          patch.order = maxOf("order", (x) => x.catId === catId && !x.done && !!x.urgent === urgent && x.id !== id) + 1000;
        }
        if (catId !== cur.catId) patch.catId = catId;
        if (urgent !== !!cur.urgent) patch.urgent = urgent;
        if (today && !inToday(cur)) {
          patch.todayDate = todayStr();
          patch.todayOrder = maxOf("todayOrder", (x) => inToday(x) && !x.done) + 1000;
        } else if (!today && inToday(cur)) patch.todayDate = null;
        if (done !== !!cur.done) {
          patch.done = done;
          patch.doneAt = done ? Date.now() : null;
          if (done && cur.todayDate && today) patch.todayDate = todayStr();
        }
        write([upd(id, patch)]);
        closeSheet();
      });
    },
  });
}

function autosize(el) {
  el.style.height = "auto";
  el.style.height = el.scrollHeight + 2 + "px";
}

function openPicker() {
  const body = () => {
    const groups = sortedLists().map((l) => {
      const items = S.tasks
        .filter((t) => t.catId === l.id && !t.done)
        .sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || (a.order ?? 0) - (b.order ?? 0));
      if (!items.length) return "";
      return `
      <section class="pick-group" style="--c:${l.color}">
        <h3><span class="pg-emoji">${esc(l.emoji)}</span>${esc(l.name)}</h3>
        <ul>${items.map((t) => `
          <li><button class="pick-row ${inToday(t) ? "on" : ""}" data-act="pick-toggle" data-id="${t.id}" aria-pressed="${inToday(t)}">
            ${t.urgent ? '<span class="urgent-dot" title="Prioritaria"></span>' : ""}
            <span class="pr-title">${esc(t.title)}</span>
            <span class="pr-sun">${I.sun}</span>
          </button></li>`).join("")}
        </ul>
      </section>`;
    }).join("");
    return groups || `<p class="muted center">No tienes tareas pendientes en tus listas.</p>`;
  };
  const count = () => S.tasks.filter((t) => inToday(t) && !t.done).length;
  openSheet({
    title: "Traer a Hoy",
    body: `<p class="sheet-hint">Toca una tarea para llevarla a Hoy. Sigue en su lista: si la marcas como hecha en un sitio, se marca en los dos.</p>
      <div id="picker">${body()}</div>
      <div class="sheet-actions sticky"><button class="btn-primary btn-block" data-act="sheet-close" id="picker-done">Listo, ${plural(count(), "tarea", "tareas")} para hoy</button></div>`,
    refresh() {
      const p = $("#picker");
      if (p) p.innerHTML = body();
      const b = $("#picker-done");
      if (b) b.textContent = `Listo, ${plural(count(), "tarea", "tareas")} para hoy`;
    },
  });
}

function openListEditor(id, fromSettings) {
  const l = id ? listById(id) : null;
  const color = l?.color || LIST_COLORS[S.lists.length % LIST_COLORS.length];
  const emoji = l?.emoji || "✨";
  const count = l ? S.tasks.filter((t) => t.catId === l.id).length : 0;
  openSheet({
    title: l ? "Editar lista" : "Nueva lista",
    back: fromSettings ? openSettings : null,
    body: `
    <form id="list-form" class="form">
      <div class="list-preview" style="--c:${color}"><span class="lp-emoji">${esc(emoji)}</span><span class="lp-name">${esc(l?.name || "Nueva lista")}</span></div>
      <label class="field"><span>Nombre</span><input class="input" name="name" maxlength="24" required value="${esc(l?.name || "")}" placeholder="p. ej. Casa"></label>
      <div class="field"><span>Emoji</span>
        <div class="emoji-grid">
          <input class="input emoji-input" name="emoji" maxlength="8" value="${esc(emoji)}" aria-label="Emoji">
          ${EMOJIS.map((e) => `<button type="button" class="emoji-opt" data-act="pick-emoji" data-e="${e}">${e}</button>`).join("")}
        </div>
      </div>
      <div class="field"><span>Color</span>
        <div class="swatches">${LIST_COLORS.map((c) => `<label class="swatch" style="--c:${c}"><input type="radio" name="color" value="${c}" ${c === color ? "checked" : ""} aria-label="Color ${c}"><span></span></label>`).join("")}</div>
      </div>
      <div class="sheet-actions">
        ${l ? `<button type="button" class="btn-ghost danger" data-act="list-delete" data-id="${l.id}" data-count="${count}">${I.trash}<span>Eliminar lista</span></button>` : "<span></span>"}
        <button type="submit" class="btn-primary">${l ? "Guardar" : "Crear lista"}</button>
      </div>
    </form>`,
    onMount(sheet) {
      const form = $("#list-form", sheet);
      const prev = $(".list-preview", sheet);
      const sync = () => {
        prev.style.setProperty("--c", form.color.value);
        $(".lp-emoji", prev).textContent = form.emoji.value || "✨";
        $(".lp-name", prev).textContent = form.name.value || "Nueva lista";
      };
      form.addEventListener("input", sync);
      form.addEventListener("change", sync);
      if (!l && matchMedia("(min-width: 700px)").matches) form.name.focus();
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = form.name.value.trim();
        if (!name) { form.name.focus(); return; }
        const data = { name, emoji: form.emoji.value.trim() || "✨", color: form.color.value };
        if (l) {
          write([upd(l.id, data, "lists")]);
        } else {
          const nid = newId();
          const order = Math.max(0, ...S.lists.map((x) => x.order ?? 0)) + 1000;
          write([{ op: "set", col: "lists", id: nid, data: { ...data, order, createdAt: Date.now() } }]);
          S.view = nid;
          LS.set("view", nid);
        }
        if (fromSettings) openSettings();
        else closeSheet();
      });
    },
  });
}

function deleteList(id) {
  const ops = S.tasks.filter((t) => t.catId === id).map((t) => ({ op: "delete", col: "tasks", id: t.id }));
  ops.push({ op: "delete", col: "lists", id });
  if (S.view === id) { S.view = "today"; LS.set("view", "today"); }
  write(ops);
  closeSheet();
  toast("Lista eliminada");
}

function openSettings() {
  const pref = LS.get("theme", "light");
  const listRows = () => sortedLists().map((l) => `
    <li class="ml-row" data-id="${l.id}" style="--c:${l.color}">
      <button class="ml-main" data-act="edit-list" data-id="${l.id}" data-from="settings">
        <span class="ml-emoji">${esc(l.emoji)}</span>
        <span class="ml-text"><b>${esc(l.name)}</b><small>${pendingIn(l.id) ? plural(pendingIn(l.id), "pendiente", "pendientes") : "Sin pendientes"}</small></span>
      </button>
      <span class="handle" aria-hidden="true">${I.grip}</span>
    </li>`).join("");
  const local = S.backend.mode === "local";
  openSheet({
    title: "Ajustes",
    body: `
    <div class="settings">
      <div class="account">
        <div class="avatar">${esc(S.user.username.charAt(0).toUpperCase())}</div>
        <div class="acc-text"><b>${esc(S.user.username)}</b><small>${local ? "Guardado en este dispositivo" : "Sincronizado en todos tus dispositivos"}</small></div>
        <button class="btn-ghost" data-act="logout">${I.logout}<span>Salir</span></button>
      </div>
      <div class="field"><span>Tema</span>
        <div class="segmented" role="radiogroup">
          ${[["light", "Claro"], ["dark", "Oscuro"], ["system", "Automático"]].map(([v, n]) => `<button class="seg ${pref === v ? "on" : ""}" role="radio" aria-checked="${pref === v}" data-act="set-theme" data-v="${v}">${n}</button>`).join("")}
        </div>
      </div>
      <div class="field"><span>Listas</span>
        <ul class="manage-lists" id="manage-lists">${listRows()}</ul>
        <button class="pill-btn" data-act="new-list" data-from="settings">${I.plus}<span>Nueva lista</span></button>
      </div>
      <div class="field"><span>Copia de seguridad</span>
        <p class="field-help">${local ? "Tus listas viven solo en este dispositivo. Guarda una copia de vez en cuando, o úsala para pasarlas a otro móvil u ordenador." : "Descarga tus listas en un archivo o recupéralas desde una copia."}</p>
        <div class="backup-row">
          <button class="btn-ghost boxed" data-act="export">${I.download}<span>Exportar copia</span></button>
          <button class="btn-ghost boxed" data-act="import">${I.upload}<span>Importar copia</span></button>
          <input type="file" id="import-file" accept="application/json,.json" hidden>
        </div>
      </div>
      <p class="about">Hecho. v${APP_VERSION}. Para tenerla como app en el iPhone: Safari → Compartir → Añadir a pantalla de inicio.</p>
    </div>`,
    onMount(sheet) {
      $("#import-file", sheet).addEventListener("change", (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (f) importBackup(f);
      });
      const ul = $("#manage-lists", sheet);
      if (window.Sortable) {
        new Sortable(ul, {
          handle: ".handle", animation: 180, forceFallback: true, ghostClass: "task-ghost", fallbackClass: "task-floating",
          onEnd() {
            const ops = [];
            [...ul.children].forEach((li, i) => {
              const l = listById(li.dataset.id);
              if (l && l.order !== (i + 1) * 1000) ops.push(upd(l.id, { order: (i + 1) * 1000 }, "lists"));
            });
            write(ops);
          },
        });
      }
    },
    refresh() {
      const ul = $("#manage-lists");
      if (ul && !document.body.classList.contains("is-dragging") && !$(".task-floating")) ul.innerHTML = listRows();
    },
  });
}

// ------------------------------------------------------------------ copia de seguridad
function exportBackup() {
  const backup = {
    app: "hecho", version: 1, exportedAt: new Date().toISOString(), username: S.user.username,
    lists: S.lists, tasks: S.tasks,
  };
  const name = `hecho-${S.user.username}-${todayStr()}.json`;
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const file = typeof File === "function" ? new File([blob], name, { type: "application/json" }) : null;
  // En el móvil abre el menú de compartir (Guardar en Archivos, AirDrop, WhatsApp…).
  if (file && matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file], title: "Copia de Hecho" }).catch(() => {});
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast("Copia descargada");
}

async function importBackup(file) {
  let backup;
  try { backup = JSON.parse(await file.text()); } catch { toast("Ese archivo no es una copia de Hecho."); return; }
  if (!backup || backup.app !== "hecho" || !Array.isArray(backup.lists) || !Array.isArray(backup.tasks)) {
    toast("Ese archivo no es una copia de Hecho.");
    return;
  }
  const ok = confirm(`Se sustituirán tus listas actuales por las de la copia (${plural(backup.lists.length, "lista", "listas")}, ${plural(backup.tasks.length, "tarea", "tareas")}). ¿Continuar?`);
  if (!ok) return;
  const strip = ({ id, ...data }) => data;
  const ops = [
    ...S.tasks.map((t) => ({ op: "delete", col: "tasks", id: t.id })),
    ...S.lists.map((l) => ({ op: "delete", col: "lists", id: l.id })),
    ...backup.lists.filter((l) => l && l.id).map((l) => ({ op: "set", col: "lists", id: l.id, data: strip(l) })),
    ...backup.tasks.filter((t) => t && t.id).map((t) => ({ op: "set", col: "tasks", id: t.id, data: strip(t) })),
  ];
  await write(ops);
  S.view = "today";
  LS.set("view", "today");
  closeSheet();
  toast("Copia importada");
}

// ------------------------------------------------------------------ aviso inferior
function toast(msg, undo) {
  const root = $("#toast-root");
  clearTimeout(S.toastTimer);
  S.undo = undo || null;
  root.innerHTML = `<div class="toast" role="status"><span>${esc(msg)}</span>${undo ? '<button data-act="undo">Deshacer</button>' : ""}</div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => root.firstElementChild?.classList.add("show")));
  S.toastTimer = setTimeout(() => {
    root.firstElementChild?.classList.remove("show");
    S.undo = null;
  }, undo ? 4500 : 2200);
}

// ------------------------------------------------------------------ eventos
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;
  const li = el.closest(".task");
  const id = el.dataset.id || li?.dataset.id;

  switch (act) {
    case "toggle": toggleTask(id, li); break;
    case "edit": openTaskEditor(id); break;
    case "today": toggleToday(id); break;
    case "view":
      S.view = el.dataset.view;
      LS.set("view", S.view);
      render();
      window.scrollTo({ top: 0 });
      $(`#tabs .tab.active`)?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      break;
    case "flag": S.flag = !S.flag; renderComposer(); $("#composer-input").focus(); break;
    case "pick": openPicker(); break;
    case "pick-toggle": toggleToday(id, true); break;
    case "collapse": {
      const c = LS.get("collapsed", {});
      c[S.view] = !c[S.view];
      LS.set("collapsed", c);
      render();
      break;
    }
    case "clear-done": {
      const done = S.tasks.filter((t) => t.catId === S.view && t.done);
      if (el.dataset.armed) {
        const copies = done.map(({ id: tid, ...data }) => ({ op: "set", col: "tasks", id: tid, data }));
        write(done.map((t) => ({ op: "delete", col: "tasks", id: t.id })));
        toast(`${plural(done.length, "tarea borrada", "tareas borradas")}`, () => write(copies));
      } else {
        el.dataset.armed = "1";
        el.textContent = `¿Borrar ${done.length}? Toca otra vez`;
        el.classList.add("armed");
        setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.textContent = "Borrar hechas"; el.classList.remove("armed"); } }, 3000);
      }
      break;
    }
    case "settings": openSettings(); break;
    case "export": exportBackup(); break;
    case "import": $("#import-file")?.click(); break;
    case "theme-toggle":
      setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
      renderNav();
      break;
    case "set-theme":
      setTheme(el.dataset.v);
      $$(".seg", el.parentElement).forEach((s) => { s.classList.toggle("on", s === el); s.setAttribute("aria-checked", String(s === el)); });
      if (S.user) renderNav();
      break;
    case "new-list": openListEditor(null, el.dataset.from === "settings"); break;
    case "edit-list": openListEditor(el.dataset.id, el.dataset.from === "settings"); break;
    case "pick-emoji": {
      const input = $("#list-form .emoji-input");
      input.value = el.dataset.e;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      break;
    }
    case "list-delete": {
      if (el.dataset.armed) { deleteList(el.dataset.id); break; }
      const n = Number(el.dataset.count);
      el.dataset.armed = "1";
      el.classList.add("armed");
      $("span", el).textContent = n ? `Se borran ${plural(n, "tarea", "tareas")}. ¿Seguro?` : "¿Seguro?";
      break;
    }
    case "task-delete": deleteTask(id); closeSheet(); break;
    case "sheet-close": closeSheet(); break;
    case "sheet-back": S.sheet?.back?.(); break;
    case "undo": S.undo?.(); S.undo = null; $("#toast-root").firstElementChild?.classList.remove("show"); break;
    case "logout": closeSheet(); S.backend.signOut(); break;
    case "login-switch": S.loginMode = S.loginMode === "in" ? "up" : "in"; renderLogin(); break;
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && S.sheet !== null) closeSheet();
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".task-main")) {
    e.preventDefault();
    openTaskEditor(e.target.closest(".task").dataset.id);
  }
  if (e.key === "Enter" && e.target.matches?.("#task-form .title-input")) {
    e.preventDefault();
    e.target.form.requestSubmit();
  }
});

boot();
