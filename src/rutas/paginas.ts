import { lazy } from "react";

// ─── Páginas con carga diferida (React.lazy) ──────────────────────────────────
// Cada una genera su propio archivo JS y se descarga recién al visitar la ruta.
// Están separadas de router.tsx para que Fast Refresh funcione (un archivo de
// componentes no debe exportar otras cosas).

// ─── Páginas públicas ────────────────────────────────────────────────
export const BrowsePage = lazy(() => import("../pages/landing/BrowsePage"));
export const AnimeDetalladoHomePage = lazy(() => import("../pages/landing/AnimeDetalladoHomePage"));
export const MangaDetalladoHomePage = lazy(() => import("../pages/landing/MangaDetalladoHomePage"));
export const PrivacidadPage = lazy(() => import("../pages/landing/PrivacidadPage"));
export const TerminosPage = lazy(() => import("../pages/landing/TerminosPage"));
export const SobreNosotrosPage = lazy(() => import("../pages/landing/SobreNosotrosPage"));
export const NotFoundPage = lazy(() => import("../pages/error/NoEncontradoPage"));

// ─── Autenticación ───────────────────────────────────────────────────
export const IniciarSesionPage = lazy(() => import("../pages/autenticacion/IniciarSesionPage"));
export const RegistroPage = lazy(() => import("../pages/autenticacion/RegistroPage"));
export const RecuperacionPasswordPage = lazy(() => import("../pages/autenticacion/RecuperacionPasswordPage"));
export const RestablecerPasswordPage = lazy(() => import("../pages/autenticacion/RestablecerPasswordPage"));
export const VerificarEmailPage = lazy(() => import("../pages/autenticacion/VerificarEmailPage"));
export const AuthCallbackPage = lazy(() => import("../pages/autenticacion/AuthCallbackPage"));

// ─── Panel de usuario ────────────────────────────────────────────────
export const PanelLayout = lazy(() => import("../components/panel/PanelLayout"));
export const InicioPage = lazy(() => import("../pages/panel/InicioPage"));
export const CatalogoAnimePage = lazy(() => import("../pages/panel/CatalogoAnimePage"));
export const CatalogoMangaPage = lazy(() => import("../pages/panel/CatalogoMangaPage"));
export const ListasAnimePage = lazy(() => import("../pages/panel/ListasAnimePage"));
export const ListasMangaPage = lazy(() => import("../pages/panel/ListasMangaPage"));
export const ListasPersonalizadasPage = lazy(() => import("../pages/panel/ListasPersonalizadasPage"));
export const NoticiasPage = lazy(() => import("../pages/panel/NoticiasPage"));
export const NoticiaDetallePage = lazy(() => import("../pages/panel/NoticiaDetallePage"));
export const MisTitulosPage = lazy(() => import("../pages/panel/MisTitulosPage"));
export const TituloPropioPage = lazy(() => import("../pages/panel/TituloPropioPage"));
export const TituloPropioFormPage = lazy(() => import("../pages/panel/TituloPropioFormPage"));
export const GruposPage = lazy(() => import("../pages/panel/GruposPage"));
export const GrupoDetalladoPage = lazy(() => import("../pages/panel/GrupoDetallePage"));
export const ConfiguracionPage = lazy(() => import("../pages/panel/ConfiguracionPage"));
export const EstadoPage = lazy(() => import("../pages/panel/EstadoPage"));
export const AnimeDetalladoPage = lazy(() => import("../pages/anime/AnimeDetalladoPage"));
export const MangaDetalladoPage = lazy(() => import("../pages/manga/MangaDetalladoPage"));
