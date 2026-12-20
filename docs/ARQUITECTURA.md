# Arquitectura del frontend de LUWA

Este documento explica cómo está organizada la nueva portada, por qué, y cómo pasar a la arquitectura definitiva cuando exista el backend.

---

## 1. Punto de partida (lo que había)

| Problema | Consecuencia |
|---|---|
| Más de 50 archivos sueltos en la raíz (`about_2.html`, `cloud_3.html`, `map3.html`, copias `.backup`…) | No se sabe cuál es la versión vigente. |
| Cada página trae su propio CSS dentro del HTML | Cambiar un color o el menú implica editar todas las páginas. |
| Traducciones por coincidencia de texto en inglés (`assets/language.js`, ~1.700 líneas) | Si alguien cambia una coma en el HTML, la traducción deja de funcionar sin avisar. |
| Datos pesados en Git (`Data/Netcdf` ≈ 100 MB, videos) | Clonar tarda y el repositorio crece sin control. |

---

## 2. Arquitectura temporal (ya aplicada en la portada)

**Estática, sin paso de compilación** (se publica igual que hoy en GitHub Pages), pero separada en **capas** con una regla de dependencias estricta. Está pensada para que el día del backend solo cambie **una** capa.

```
LUWA/
├── index.html                  ← Portada: solo estructura y textos por defecto
├── content/                    ← DATOS (lo que mañana devolverá la API)
│   ├── services.json           (servicios + imagen de cada uno)
│   ├── showcase.json           (ejemplos: comparador, GIF satelital, simulación CTM)
│   ├── gases.json
│   ├── tools.json
│   ├── team.json               (Nosotros)
│   ├── network.json            (Red y recursos)
│   ├── methods.json            (Datos y Métodos)
│   ├── sensing.json            (Red de Sensores: galería y clientes)
│   └── emission-factors.json   (Calculadora de carbono)
├── i18n/                       ← TEXTOS DE INTERFAZ por clave
│   ├── es.json  en.json  nl.json
└── src/
    ├── core/                   ← Infraestructura, no sabe nada de LUWA
    │   ├── loader.js           (cómo se leen archivos)
    │   ├── i18n.js             (idioma, traducciones, data-i18n)
    │   ├── page.js             (arranque común de las páginas internas)
    │   ├── media.js            (fondo de marca si falta una imagen)
    │   └── reveal.js           (animación de aparición al hacer scroll)
    ├── services/               ← ÚNICA puerta de entrada a los datos
    │   ├── config.js           (API_BASE = null → hoy lee content/)
    │   ├── content.service.js  (contenido: servicios, equipo, métodos, factores…)
    │   └── auth.service.js     (inicio de sesión en LUWA Cloud)
    ├── components/             ← Piezas reutilizables en cualquier página
    │   ├── luwa-header.js      <luwa-header active="home">  (usa el LOGO.png oficial)
    │   ├── luwa-footer.js      <luwa-footer>
    │   └── icons.js            (íconos de línea)
    ├── features/               ← Una carpeta por página o funcionalidad
    │   └── home/
    │       ├── home.page.js    (controlador de la portada)
    │       ├── orbit-globe.js  (fondo animado: planeta + satélite)
    │       ├── showcase.js     (bloque "Nuestro trabajo en acción")
    │       ├── service-router.js (bloque "¿Qué necesitas?")
    │       ├── land-dots.js    (mapa de continentes en pixeles)
    │       └── home.css
    │   ├── about/              (Nosotros: about.page.js + about.css)
    │   ├── consultancy/        (Servicios)
    │   ├── contact/            (Contacto)
    │   ├── network/            (Red y recursos)
    │   ├── data/               (Datos y Métodos)
    │   ├── sensing/            (Red de Sensores + sensor-network.js)
    │   ├── auth/               (Conectar a la Nube)
    │   ├── cloud/              (Panel de la Nube)
    │   ├── carbon/             (Calculadora de carbono + carbon.model.js)
    │   └── estimator/          (Estimar simulación + hpc.model.js)
    └── styles/                 ← Sistema de diseño
        ├── tokens.css          (colores, tipografías, espacios)
        ├── base.css
        ├── header.css
        ├── footer.css
        └── page.css            (encabezado de página, secciones, tarjetas, formularios)
```

### Regla de dependencias

```
features  →  components  →  services  →  core
   (vista)      (vista)      (datos)    (infra)
```

- Una capa solo puede importar de las capas a su derecha.
- **Ninguna vista hace `fetch`** ni lee JSON: siempre le pide los datos a `services/`.
- Los textos de interfaz no se escriben en JavaScript: van en `i18n/*.json`.
- Los colores y tipografías no se escriben a mano: se usan las variables de `tokens.css`.

### Contrato de datos

`content/services.json` tiene exactamente la forma que tendrá la respuesta de `GET /api/services?lang=es`. El servicio aplana el idioma pedido:

```json
{
  "id": "emisiones",
  "art": "inversion",
  "primary":   { "href": "contact.html" },
  "secondary": { "href": "carbono.html" },
  "need": "Saber cuánto emite una fuente o región",
  "title": "Estimación de emisiones",
  "kicker": "Inversión satelital",
  "body": "…", "who": "…", "get": "…",
  "steps": ["…", "…", "…"],
  "primaryLabel": "Solicitar estimación",
  "secondaryLabel": "Probar la calculadora de carbono"
}
```

### Tareas frecuentes

| Quiero… | Edito… |
|---|---|
| Cambiar el texto de un servicio | `content/services.json` (los 3 idiomas están juntos) |
| Agregar un servicio | Un objeto nuevo en `content/services.json`. Aparece solo en la portada y en el menú. |
| Cambiar un texto de la interfaz | `i18n/es.json`, `en.json` y `nl.json` (misma clave) |
| Cambiar el color de marca | `src/styles/tokens.css` |
| Cambiar un ejemplo (mapa, GIF, video) | `content/showcase.json` |
| Cambiar la imagen de un servicio | campo `image` en `content/services.json` |

**El logo no se modifica:** todas las piezas usan `assets/imagenes/imagenes_generales/LOGO.png` tal cual.
| Poner el menú nuevo en otra página | Ver sección 4 |

### Trabajar en local

Como se usan módulos de JavaScript (`type="module"`), la página **no funciona con doble clic** (`file://`). Hay que abrirla con un servidor:

- VS Code → extensión **Live Server** → "Open with Live Server", o
- en la carpeta del repo: `python -m http.server 8000` y abrir `http://localhost:8000`.

En GitHub Pages funciona sin hacer nada.

---

## 3. Arquitectura definitiva (cuando exista el backend)

La propuesta es **separar frontend y backend** y comunicarlos por una API REST. El patrón Modelo-Vista-Controlador vive **dentro del backend**; el frontend se queda con las capas de arriba.

```
┌────────────── Frontend (este repo) ──────────────┐        ┌──────────── Backend ─────────────┐
│ features → components → services ───────────────────────► │ API REST  (/api/services, …)     │
│                              (API_BASE)          │  JSON   │ Controladores / Vistas           │
└──────────────────────────────────────────────────┘        │ Modelos  ──► Base de datos       │
                                                             │ Cola de trabajos (simulaciones)  │
                                                             └──────────────────────────────────┘
```

### Opciones para el backend

| Opción | A favor | En contra |
|---|---|---|
| **A. Django + Django REST Framework** (recomendada) | Python, como los scripts y los modelos del equipo. Panel de administración incluido: los directivos pueden editar servicios y textos sin tocar código. Autenticación, ORM y migraciones listas. Se integra con Celery para encolar simulaciones de LUWA Cloud. | Más pesado que un micro-framework. |
| B. FastAPI | Muy rápido, asíncrono, ideal para servir datos científicos (NetCDF, series). | No trae panel de administración ni autenticación: hay que construirlos. |
| C. Seguir con Supabase (ya se usa para visitas) | Casi sin servidor propio: base de datos, autenticación y almacenamiento gestionados. | La lógica científica (inversiones, simulaciones) igual necesita un servicio aparte. |

**Recomendación:** A, con el frontend actual consumiéndola. Si el equipo prefiere moverse muy rápido al inicio, C para contenido y autenticación, y un servicio en Python solo para los cálculos.

### Qué cambia en el frontend ese día

1. `src/services/config.js` → `export const API_BASE = 'https://api.luwaapp.com/v1';`
2. Nada más en las vistas: `content.service.js` ya tiene el camino de la API.
3. Los archivos de `content/` pasan a ser datos iniciales (*fixtures*) del backend.

---

## 4. Estado de las páginas

| Página | Archivo | Estado |
|---|---|---|
| Inicio | `index.html` | ✅ Migrada |
| Nosotros | `about.html` | ✅ Migrada (`content/team.json`) |
| Servicios | `consultancy-services.html` | ✅ Migrada, código en `src/features/consultancy/` (mismo `content/services.json` que la portada; `featured: false` = solo en esta página) |
| Contacto | `contact.html` | ✅ Migrada (envía a los mismos dos destinatarios de Formspree) |
| Red y recursos | `network.html` | ✅ Migrada (`content/network.json`) |
| Datos y Métodos | `data-methods.html` | 🟡 Diseño y estructura nuevos. La tabla técnica LOTOS-EUROS aún se traduce con `language.js` |
| Red de Sensores | `sensing.html` | 🟡 Diseño y estructura nuevos. Los textos del panel de analítica aún se traducen con `language.js` |
| Conectar a la Nube | `auth.html` | ✅ Migrada (`src/services/auth.service.js` hace el inicio de sesión) |
| Panel de la Nube | `cloud.html` | ✅ Migrada (sin sesión vuelve a `auth.html`) |
| Calculadora de carbono | `carbono.html` | ✅ Migrada (factores en `content/emission-factors.json`, cálculo en `carbon.model.js`) |
| Estimar simulación | `leaflet_hpc_estimate.html` | ✅ Migrada (cálculo en `src/features/estimator/hpc.model.js`, idéntico al anterior) |
| Selección de dominio, atlas, visitas | `map.html`, `agricultural-atlas.html`, `visits.html` | ⏳ Pendientes |

**Regla de nombres:** `src/services/` es la capa de datos (habla con archivos o APIs). Las páginas van en `src/features/<página>/`. Por eso la página de servicios usa la carpeta `consultancy/` y no `services/`.

Las versiones anteriores de las páginas migradas están en `backups/paginas_anteriores_2026-12/`.

### Crear una página nueva

1. Copiar la estructura de `network.html` (la más simple): `<body data-page="nombre">`, `<luwa-header>`, `.ph` (encabezado), secciones `.sec`, `<luwa-footer>`.
2. Crear `src/features/nombre/nombre.page.js` con `bootPage({ render })` y su `nombre.css`.
3. Textos en `i18n/*.json` bajo `pages.nombre` (incluye `meta.title`). Datos en `content/nombre.json` y una función en `content.service.js`.

## 5. Plan de migración del resto del sitio

1. **Portada** — hecho.
2. **Menú y pie en todas las páginas**: en cada página agregar

   ```html
   <link rel="stylesheet" href="src/styles/tokens.css">
   <link rel="stylesheet" href="src/styles/base.css">
   <link rel="stylesheet" href="src/styles/header.css">
   <script type="module">
     import { setLanguage, detectLanguage } from './src/core/i18n.js';
     import './src/components/luwa-header.js';
     setLanguage(detectLanguage());
   </script>
   <luwa-header active="data"></luwa-header>
   ```

   y quitar su `<header>` y `<nav>` antiguos. Hacerlo página por página, empezando por las más visitadas.
3. **Traducciones**: al migrar cada página, pasar sus textos de `language.js` a `i18n/*.json` con claves. Cuando ninguna página use `language.js`, se elimina.
4. **Limpieza de la raíz**: borrar duplicados (`about_2/3`, `cloud_2/3`, `map3/4/5`, `carbono_bkup`, `*.backup_*`) una vez confirmado cuál es el vigente. La carpeta `backups/` no hace falta: Git ya guarda el historial.
5. **Datos pesados**: sacar `Data/Netcdf` y los videos a almacenamiento externo (o Git LFS) y enlazarlos.

---

## 6. Convenciones

- Archivos y carpetas en minúsculas, con guiones: `service-router.js`.
- Una carpeta por funcionalidad en `src/features/`.
- Sin dos puntos (`:`) ni caracteres especiales en nombres de archivo (Windows no los admite: es lo que rompió el clon con los `Zone.Identifier`).
- `.gitignore` incluye `*Zone.Identifier` y `*com.dropbox.attrs`.