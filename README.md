# Hecho.

Tus listas de cosas que hacer, como app en el iPhone: **Hoy**, **Diario**, **PPV**, **Proyectos** y **Otros** (y las que quieras crear).

- Cajas por prioridad: 🟥 Prioritarias arriba, 🟨 El resto y 🟩 Hechas al final, tachadas.
- Arrastra desde los puntitos `⋮⋮` para reordenar o pasar una tarea de una caja a otra.
- Con el ☀️ llevas una tarea a **Hoy**. Es la misma tarea: si la marcas en un sitio, se marca en los dos. Lo que no termines hoy sigue mañana.
- Si pegas varias líneas en la barra de añadir, se crea una tarea por línea.
- Tema claro (por defecto), oscuro o automático. Funciona sin conexión.
- Usuario y contraseña. La sesión se queda guardada en el dispositivo.

Por defecto **todo se guarda en el propio dispositivo**. No hace falta configurar nada.

---

## 1. Subirla a GitHub (unos 5 minutos)

1. Entra en [github.com](https://github.com) → **New repository**. Ponle un nombre, por ejemplo `hecho`, déjalo **Public** y créalo.
2. En el repositorio vacío: **uploading an existing file** → arrastra **todo el contenido** de esta carpeta (los archivos y las carpetas `css`, `js` e `icons`, no la carpeta de fuera) → **Commit changes**.
3. **Settings** → **Pages** → en *Branch* elige `main` y `/ (root)` → **Save**.
4. Espera 1 o 2 minutos. Tu app estará en `https://TU-USUARIO.github.io/hecho/`.

## 2. Instalarla en el iPhone

1. Abre esa dirección en **Safari** (en otro navegador no sale la opción).
2. Botón **Compartir** → **Añadir a pantalla de inicio** → **Añadir**.
3. Abre la app **desde el icono** y crea tu cuenta ahí.

> ⚠️ En el iPhone, la app de la pantalla de inicio y Safari guardan los datos por separado. Crea tu cuenta y apunta las cosas **siempre desde el icono**.

## 3. Lo que tienes que saber del modo local

- Los datos viven **solo en ese dispositivo**: lo que apuntes en el móvil no aparece en el ordenador.
- Si borras la app de la pantalla de inicio o los datos de Safari, **se pierde lo apuntado**.
- Por eso en **Ajustes → Copia de seguridad** puedes **Exportar** un archivo (en el iPhone se abre el menú de compartir: Guardar en Archivos, AirDrop, WhatsApp…) e **Importarlo** en otro dispositivo o tras reinstalar.
- Tus amigos pueden usar la misma dirección: cada uno crea su usuario en su móvil y ve solo lo suyo.

---

## Personalizar

Todo lo configurable está en **`js/config.js`**:

- **`DEFAULT_LISTS`**: las listas que se crean la primera vez (nombre, emoji y color).
- **`STARTER_TASKS`**: tareas que aparecen al crear la cuenta. Pon tu usuario como clave:

  ```js
  "pablo": [
    { list: "diario", title: "Hacer la compra", urgent: true, today: true },
    { list: "ppv", title: "Leer 10 minutos" },
    { list: "proyectos", title: "Montar la web", notes: "Primero el diseño" },
  ],
  ```

  Solo se crean **una vez**, al registrar ese usuario por primera vez en ese dispositivo.

Para cambiar el resto (renombrar listas, colores, emojis, crear o borrar listas) no hay que tocar código: **Ajustes** o el lápiz ✏️ de cada lista.

## Actualizar la app

Sube los archivos cambiados a GitHub. Si en el móvil no ves los cambios, cambia `hecho-v1` por `hecho-v2` en `sw.js` y vuelve a subirlo. Al abrir la app dos veces se actualiza.

---

## Opcional: sincronizar entre dispositivos con Firebase

Solo si algún día quieres ver lo mismo en el móvil y en el ordenador.

1. [console.firebase.google.com](https://console.firebase.google.com) → **Crear proyecto** (Analytics no hace falta).
2. **Authentication** → *Comenzar* → **Correo electrónico/contraseña** → Activar.
3. **Firestore Database** → *Crear base de datos* → modo **producción** → ubicación `europe-southwest1 (Madrid)`.
4. Firestore → **Reglas** → pega el contenido de `firestore.rules` → **Publicar**.
5. ⚙️ **Configuración del proyecto** → *Tus apps* → icono **`</>`** (web) → regístrala → copia el objeto `firebaseConfig`.
6. Pégalo en `js/config.js` en lugar del que pone `PEGA_AQUI`, sube el cambio a GitHub y cambia la versión en `sw.js`.
7. Authentication → **Configuración** → *Dominios autorizados* → añade `TU-USUARIO.github.io`.

Al pasar a Firebase empiezas con listas nuevas: **exporta una copia antes** e impórtala después de entrar.
La `apiKey` de Firebase puede ser pública sin problema: lo que protege tus datos son las reglas del paso 4.

## Archivos

```
index.html            página principal
css/styles.css        diseño (colores, tema claro/oscuro)
js/config.js          ← lo único que necesitas tocar
js/app.js             la app
js/store.js           guardado (local o Firebase)
js/vendor/            librería para arrastrar (SortableJS)
icons/                logo e iconos para el iPhone
manifest.webmanifest  datos para instalarla como app
sw.js                 funcionamiento sin conexión
firestore.rules       reglas de seguridad (solo si usas Firebase)
```
