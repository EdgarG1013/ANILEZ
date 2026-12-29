<p align="center">
  <a href="https://anilez.site">
    <img src=".github/assets/banner.svg" alt="ANILEZ — Tu anime y manga, organizado en un solo lugar" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://anilez.site"><img alt="Sitio web" src="https://img.shields.io/badge/anilez.site-visitar-946ED9?style=for-the-badge&labelColor=110F1A"></a>
  <a href="https://github.com/EdgarG1013/ANILEZ-API"><img alt="API" src="https://img.shields.io/badge/backend-ANILEZ%20API-946ED9?style=for-the-badge&labelColor=110F1A"></a>
  <a href="LICENSE.md"><img alt="Licencia" src="https://img.shields.io/badge/licencia-Apache%202.0-946ED9?style=for-the-badge&labelColor=110F1A"></a>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white&labelColor=110F1A">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white&labelColor=110F1A">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white&labelColor=110F1A">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white&labelColor=110F1A">
  <img alt="TanStack Query" src="https://img.shields.io/badge/TanStack%20Query-5-FF4154?style=flat-square&logo=reactquery&logoColor=white&labelColor=110F1A">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-deploy-ffffff?style=flat-square&logo=vercel&logoColor=white&labelColor=110F1A">
</p>

<br>

**ANILEZ** es una aplicación web para llevar el control de todo el anime y manga que ves y lees. Explora el catálogo, agrega títulos a tu biblioteca, marca tu progreso por episodio o capítulo y arma colecciones propias con listas personalizadas.

Este repositorio contiene el **frontend**. La API vive en [ANILEZ API](https://github.com/EdgarG1013/ANILEZ-API).

<p align="center">
  <img src=".github/assets/mockup.webp" alt="ANILEZ en escritorio y móvil" width="100%">
</p>

## Contenido

- [Funcionalidades](#funcionalidades)
- [Stack](#stack)
- [Primeros pasos](#primeros-pasos)
- [Scripts](#scripts)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Arquitectura](#arquitectura)
- [Despliegue](#despliegue)
- [Licencia y marca](#licencia-y-marca)

## Funcionalidades

| | |
|---|---|
| **Catálogo** | Búsqueda de anime y manga con filtros por tipo, género, año, temporada, estado y orden. Fichas de detalle con sinopsis, personajes, episodios, tráiler, dónde verlo y títulos relacionados. |
| **Biblioteca personal** | Estados (viendo, por ver, completado, pausado, descartado), progreso, puntuación, favoritos, notas, fechas y etiquetas. |
| **Listas personalizadas** | Listas con nombre propio que mezclan anime y manga, con el mismo diseño que las listas normales: estado, progreso y favorito se comparten con la biblioteca. Orden manual por arrastre. |
| **Mis títulos** | Crea anime o manga que no están en el catálogo con un asistente de 6 pasos (portada y banner subidos o por URL, personajes, episodios generados con fechas, canciones, enlaces que se nombran solos y títulos relacionados del catálogo). Vista previa en vivo, borrador automático y el mismo detalle que el catálogo, con seguimiento. |
| **Noticias** | Noticias de anime y manga de MyAnimeList (en inglés) con búsqueda, etiquetas y detalle completo; los enlaces a fichas llevan a las fichas de ANILEZ. Filtro "De mi biblioteca". |
| **Notificaciones** | Aviso en la campana cuando sale una noticia de un título de tu biblioteca, y resumen por correo diario, semanal o desactivado. |
| **Grupos** | Colecciones con portada, descripción y varias listas ordenables, que pueden incluir títulos que no están en tu biblioteca. |
| **Importar / exportar** | Copia de seguridad de toda la biblioteca en JSON o TXT, e importación con progreso y sincronización con el servidor. |
| **Cuenta** | Registro con verificación de correo, inicio de sesión con Google o Discord, recuperación de contraseña, cambio de correo, foto de perfil y filtro de contenido para adultos. |
| **Diseño** | Interfaz oscura y responsiva, pensada primero para móvil. |

## Stack

- **[React 19](https://react.dev)** + **[TypeScript](https://www.typescriptlang.org)** sobre **[Vite](https://vite.dev)**
- **[React Router 7](https://reactrouter.com)** con carga diferida de rutas (`React.lazy`)
- **[TanStack Query](https://tanstack.com/query)** para el catálogo: caché, deduplicación y reintentos
- **[Tailwind CSS 4](https://tailwindcss.com)** y **[Lucide](https://lucide.dev)** para la interfaz
- **[Axios](https://axios-http.com)** con un adaptador propio que encola y espacia las peticiones

## Primeros pasos

### Requisitos

- [Node.js](https://nodejs.org) 22 o superior
- [pnpm](https://pnpm.io) 10 o superior
- La [API de ANILEZ](https://github.com/EdgarG1013/ANILEZ-API) corriendo en local o una URL de la API desplegada

### Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/EdgarG1013/ANILEZ.git
cd ANILEZ

# 2. Instalar dependencias
pnpm install

# 3. Configurar las variables de entorno
cp .env.example .env

# 4. Levantar el servidor de desarrollo (http://localhost:3000)
pnpm dev
```

### Variables de entorno

| Variable | Descripción | Ejemplo |
|---|---|---|
| `VITE_BACKEND_URL` | URL base de la API, incluido el prefijo `/api` | `http://localhost:8000/api` |

## Scripts

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Servidor de desarrollo con recarga en caliente |
| `pnpm build` | Revisa los tipos (`tsc -b`) y genera el build de producción en `dist/` |
| `pnpm preview` | Sirve el build de producción en local |
| `pnpm lint` | Ejecuta ESLint |

## Estructura del proyecto

```text
src/
├── api/                  # Comunicación con la API
│   ├── axios.ts          # Cliente HTTP: token, sesión expirada (401)
│   ├── requestQueue.ts   # Cola que espacia las peticiones y reintenta los 429
│   ├── consultas.ts      # Hooks de TanStack Query para el catálogo
│   ├── respuesta.ts      # Formato { ok, mensaje, data } de las respuestas
│   ├── errores.ts        # Lectura de mensajes de error de la API
│   └── *Service.ts       # Un servicio por recurso: auth, catálogo, listas, grupos
├── store/
│   ├── auth.tsx          # Sesión del usuario
│   ├── biblioteca/       # Listas y grupos (estado global con actualizaciones optimistas)
│   └── importExport/     # Exportación JSON/TXT e importación con sincronización
├── pages/                # Una carpeta por sección: landing, autenticación, panel…
├── components/           # Componentes por dominio: landing, anime, panel, ui, compartido
├── rutas/paginas.ts      # Páginas con carga diferida
├── router.tsx            # Definición de rutas
└── main.tsx              # Punto de entrada y providers
```

## Arquitectura

```text
          ┌──────────────────────────── main.tsx ────────────────────────────┐
          │  QueryClientProvider → AuthProvider → BibliotecaProvider → Router │
          └──────────────────────────────────────────────────────────────────┘
                    │                         │                       │
         Catálogo (solo lectura)      Biblioteca del usuario      Sesión
          api/consultas.ts            store/biblioteca/           store/auth.tsx
          (TanStack Query)            (optimista + caché local)
                    └───────────────┬─────────┴───────────────────────┘
                              api/*Service.ts
                                     │
                     api/axios.ts → api/requestQueue.ts → ANILEZ API
```

- **Respuestas uniformes.** La API responde siempre `{ ok, mensaje?, data? }` o, si hay error, `{ ok: false, statusCode, mensaje, errores? }`. Los servicios devuelven solo `data` y `extraerMensajeError` muestra el `mensaje`.
- **Catálogo con caché.** Las consultas de solo lectura usan TanStack Query: volver a una página ya vista no repite la petición y dos componentes que piden lo mismo comparten una sola llamada. Eso ayuda a no agotar el límite de la API de datos.
- **Biblioteca optimista.** Agregar, editar o quitar títulos actualiza la interfaz al instante y revierte el cambio si el servidor falla. Hay un único provider, que se sincroniza al iniciar sesión y se vacía al cerrarla.
- **Sesión.** El token se envía en `Authorization`. Si la API responde `401` a una petición autenticada, se limpia la sesión y se vuelve al login. El inicio de sesión con Google o Discord vuelve con un código de un solo uso en el fragmento de la URL (`#codigo=…`), que se canjea por el token.
- **Carga diferida.** Solo la portada va en el bundle inicial; el resto de las páginas, incluido todo el panel, se descarga al visitarlas.

## Despliegue

El proyecto se despliega en **[Vercel](https://vercel.com)** como SPA (`vercel.json` reescribe todas las rutas a `index.html`).

1. Importa el repositorio en Vercel (framework: Vite).
2. Define `VITE_BACKEND_URL` con la URL pública de la API.
3. Cada push a la rama de producción genera un despliegue nuevo.

> [!IMPORTANT]
> El frontend y la API deben desplegarse en versiones compatibles: el formato de respuesta y el flujo de OAuth dependen de ambos lados.

## Licencia y marca

El código se distribuye bajo la licencia **Apache 2.0**. El nombre **ANILEZ**, sus logotipos e identidad visual son propiedad del autor y no están cubiertos por esa licencia. Consulta [LICENSE.md](LICENSE.md) para los detalles.

<br>

<p align="center">
  <img src=".github/assets/isotipo.svg" alt="" width="56"><br>
  <sub>Hecho con ♥ para quienes nunca terminan su lista de pendientes.</sub>
</p>
