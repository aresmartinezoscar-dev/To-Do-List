// Capa de datos: modo local (en el dispositivo, por defecto) o Firebase (opcional, para sincronizar).
// Ambas exponen la misma interfaz para que la app no tenga que saber cuál usa.

const FIREBASE_VERSION = "13.4.0";
const CDN = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;

export function isConfigured(cfg) {
  return !!(cfg && cfg.apiKey && !String(cfg.apiKey).startsWith("PEGA"));
}

export async function createBackend(cfg, domain) {
  return isConfigured(cfg) ? firebaseBackend(cfg, domain) : localBackend();
}

const toEmail = (username, domain) => `${username}@${domain}`;
const fromEmail = (email = "") => email.split("@")[0];

// ---------------------------------------------------------------- Firebase
async function firebaseBackend(cfg, domain) {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(`${CDN}/firebase-app.js`),
    import(`${CDN}/firebase-auth.js`),
    import(`${CDN}/firebase-firestore.js`),
  ]);

  const app = initializeApp(cfg);
  const auth = A.getAuth(app);
  // La sesión se guarda en el dispositivo y no caduca: no hay que volver a entrar.
  try { await A.setPersistence(auth, A.browserLocalPersistence); } catch {}

  let db;
  try {
    db = F.initializeFirestore(app, {
      localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
    });
  } catch {
    db = F.getFirestore(app);
  }

  let unsubs = [];
  const col = (uid, name) => F.collection(db, "users", uid, name);

  return {
    mode: "firebase",
    onAuth(cb) {
      return A.onAuthStateChanged(auth, (u) =>
        cb(u ? { uid: u.uid, username: u.displayName || fromEmail(u.email) } : null)
      );
    },
    async signIn(username, password) {
      await A.signInWithEmailAndPassword(auth, toEmail(username, domain), password);
    },
    async signUp(username, password) {
      const cred = await A.createUserWithEmailAndPassword(auth, toEmail(username, domain), password);
      try { await A.updateProfile(cred.user, { displayName: username }); } catch {}
    },
    async signOut() {
      this.stop();
      await A.signOut(auth);
    },
    async isSeeded(uid) {
      const snap = await F.getDoc(F.doc(db, "users", uid));
      return snap.exists() && !!snap.data().seeded;
    },
    async markSeeded(uid, username) {
      await F.setDoc(F.doc(db, "users", uid), { seeded: true, username, seededAt: Date.now() }, { merge: true });
    },
    subscribe(uid, cb, onError) {
      this.stop();
      const state = { lists: null, tasks: null };
      const emit = () => { if (state.lists && state.tasks) cb({ lists: state.lists, tasks: state.tasks }); };
      const map = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      unsubs.push(F.onSnapshot(col(uid, "lists"), (s) => { state.lists = map(s); emit(); }, onError));
      unsubs.push(F.onSnapshot(col(uid, "tasks"), (s) => { state.tasks = map(s); emit(); }, onError));
    },
    async write(uid, ops) {
      for (let i = 0; i < ops.length; i += 450) {
        const batch = F.writeBatch(db);
        for (const o of ops.slice(i, i + 450)) {
          const ref = F.doc(db, "users", uid, o.col, o.id);
          if (o.op === "set") batch.set(ref, o.data);
          else if (o.op === "update") batch.update(ref, o.data);
          else if (o.op === "delete") batch.delete(ref);
        }
        await batch.commit();
      }
    },
    stop() {
      unsubs.forEach((u) => u());
      unsubs = [];
    },
  };
}

// ---------------------------------------------------------------- Local (en el dispositivo)
async function hashPassword(username, password) {
  const bytes = new TextEncoder().encode(`hecho:${username}:${password}`);
  if (!crypto.subtle) return btoa(unescape(encodeURIComponent(`${username}:${password}`)));
  const buf = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const authError = (code) => Object.assign(new Error(code), { code });

function localBackend() {
  const KEY = "hecho.local.db";
  const USER = "hecho.local.user";
  let db = {};
  try { db = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch {}
  let current = localStorage.getItem(USER);
  if (current && !db[current]) current = null;
  let authCb = null;
  let listener = null;

  // Pide al navegador que no borre estos datos aunque falte espacio.
  try { navigator.storage?.persist?.(); } catch {}

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { throw authError("storage-full"); }
  };
  const data = () => (db[current] ||= { lists: {}, tasks: {}, seeded: false });
  const emit = () => {
    if (!listener || !current) return;
    const d = data();
    listener({
      lists: Object.values(d.lists).map((x) => ({ ...x })),
      tasks: Object.values(d.tasks).map((x) => ({ ...x })),
    });
  };
  const login = (username) => {
    current = username;
    localStorage.setItem(USER, username);
    authCb?.({ uid: username, username });
  };

  return {
    mode: "local",
    onAuth(cb) {
      authCb = cb;
      setTimeout(() => cb(current ? { uid: current, username: current } : null), 0);
      return () => {};
    },
    async signIn(username, password) {
      const u = db[username];
      if (!u) throw authError("auth/user-not-found");
      if (u.pass && u.pass !== (await hashPassword(username, password))) throw authError("auth/invalid-credential");
      login(username);
    },
    async signUp(username, password) {
      if (db[username]) throw authError("auth/email-already-in-use");
      db[username] = { lists: {}, tasks: {}, seeded: false, pass: await hashPassword(username, password) };
      save();
      login(username);
    },
    async signOut() {
      listener = null;
      current = null;
      localStorage.removeItem(USER);
      authCb?.(null);
    },
    async isSeeded() { return !!data().seeded; },
    async markSeeded() { data().seeded = true; save(); },
    subscribe(uid, cb) { listener = cb; setTimeout(emit, 0); },
    async write(uid, ops) {
      const d = data();
      for (const o of ops) {
        const c = d[o.col];
        if (o.op === "set") c[o.id] = { ...o.data, id: o.id };
        else if (o.op === "update") { if (c[o.id]) Object.assign(c[o.id], o.data); }
        else if (o.op === "delete") delete c[o.id];
      }
      save();
      emit();
    },
    stop() { listener = null; },
  };
}
