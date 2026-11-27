// ============================================================
//  Hecho. — CONFIGURACIÓN
//  Este es el ÚNICO archivo que necesitas tocar.
// ============================================================

// 1) DÓNDE SE GUARDAN LOS DATOS
//    Tal cual está (apiKey: "PEGA_AQUI") → MODO LOCAL: todo se guarda en el propio dispositivo.
//    No necesitas Firebase ni nada más. No se sincroniza entre móvil y ordenador
//    (para eso está Ajustes → Exportar / Importar copia).
//
//    OPCIONAL: si algún día quieres sincronizar entre dispositivos, pega aquí la configuración
//    de tu app web de Firebase (Consola de Firebase → ⚙ Configuración del proyecto → Tus apps → Config).
//    Ojo: al cambiar a Firebase empiezas con listas nuevas; exporta antes una copia e impórtala después.
export const firebaseConfig = {
  apiKey: "PEGA_AQUI",
  authDomain: "TU-PROYECTO.firebaseapp.com",
  projectId: "TU-PROYECTO",
  storageBucket: "TU-PROYECTO.firebasestorage.app",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:0000000000000000",
};

// Por debajo, cada usuario se guarda en Firebase como  usuario@USERNAME_DOMAIN.
// No hace falta que sea un dominio real. No lo cambies una vez haya usuarios creados.
export const USERNAME_DOMAIN = "hecho.app";

// 2) Listas que se crean la primera vez que entra un usuario.
//    (Luego se pueden renombrar, recolorear, borrar o añadir más desde la app.)
export const DEFAULT_LISTS = [
  { key: "diario",    name: "Diario",    emoji: "📋", color: "#2B8FD9" },
  { key: "ppv",       name: "PPV",       emoji: "🕊️", color: "#8E4EC6" },
  { key: "proyectos", name: "Proyectos", emoji: "🚀", color: "#1A9E8F" },
  { key: "otros",     name: "Otros",     emoji: "📦", color: "#64748B" },
];

// 3) Tareas iniciales. Se crean UNA sola vez, al entrar por primera vez.
//    - La clave es el nombre de usuario (en minúsculas). "*" = cualquier otro usuario (p. ej. tus amigos).
//    - list: la "key" de la lista de arriba. urgent: true → va a la caja roja. today: true → aparece también en Hoy.
export const STARTER_TASKS = {
  // "tu_usuario": [
  //   { list: "diario", title: "Hacer la compra", urgent: true, today: true },
  //   { list: "ppv", title: "Leer 10 minutos" },
  //   { list: "proyectos", title: "Montar la web", notes: "Primero el diseño" },
  // ],
  "*": [
    { list: "otros", title: "Toca el círculo para marcar una tarea como hecha" },
    { list: "otros", title: "Pulsa el sol para llevar una tarea a Hoy", urgent: true },
    { list: "otros", title: "Arrastra desde los puntitos para reordenar o pasarla a Prioritarias" },
  ],
};

// Colores disponibles para las listas.
export const LIST_COLORS = [
  "#2B8FD9", "#5B5BD6", "#8E4EC6", "#D6457A",
  "#E5603F", "#D68A00", "#3E9B4F", "#1A9E8F", "#64748B",
];
