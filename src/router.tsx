import { Suspense, type ComponentType, type LazyExoticComponent } from "react";
import { createBrowserRouter } from "react-router-dom";
import App from "./App";
import ProtectedRoute from "./components/ProtectedRoute";
import CargandoPagina from "./components/compartido/CargandoPagina";
// La portada se incluye en el bundle inicial: es la página de entrada más común
import HomePage from "./pages/landing/HomePage";
import {
  BrowsePage,
  AnimeDetalladoHomePage,
  MangaDetalladoHomePage,
  PrivacidadPage,
  TerminosPage,
  SobreNosotrosPage,
  NotFoundPage,
  IniciarSesionPage,
  RegistroPage,
  RecuperacionPasswordPage,
  RestablecerPasswordPage,
  VerificarEmailPage,
  AuthCallbackPage,
  PanelLayout,
  InicioPage,
  CatalogoAnimePage,
  CatalogoMangaPage,
  ListasAnimePage,
  ListasMangaPage,
  ListasPersonalizadasPage,
  NoticiasPage,
  NoticiaDetallePage,
  MisTitulosPage,
  TituloPropioPage,
  TituloPropioFormPage,
  GruposPage,
  GrupoDetalladoPage,
  ConfiguracionPage,
  EstadoPage,
  AnimeDetalladoPage,
  MangaDetalladoPage,
} from "./rutas/paginas";

// ─── Rutas con carga diferida ─────────────────────────────────────────────────
// Cada página se descarga recién cuando se visita (ver rutas/paginas.ts).
// Así, quien entra a la portada no descarga el panel, la configuración ni los formularios.

type Pagina = LazyExoticComponent<ComponentType>;

function cargar(pagina: Pagina, pantallaCompleta = false) {
  const Componente = pagina;
  return (
    <Suspense fallback={<CargandoPagina pantallaCompleta={pantallaCompleta} />}>
      <Componente />
    </Suspense>
  );
}

// ─── Definición centralizada de rutas ─────────────────────────────────────────

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "explorar", element: cargar(BrowsePage) },
      { path: "anime/:id", element: cargar(AnimeDetalladoHomePage) },
      { path: "manga/:id", element: cargar(MangaDetalladoHomePage) },
      { path: "privacidad", element: cargar(PrivacidadPage) },
      { path: "terminos", element: cargar(TerminosPage) },
      { path: "sobre-nosotros", element: cargar(SobreNosotrosPage) },
      { path: "*", element: cargar(NotFoundPage) },
    ],
  },
  // Páginas de autenticación — a pantalla completa, sin Navbar/Footer
  { path: "/iniciar-sesion", element: cargar(IniciarSesionPage, true) },
  { path: "/registro", element: cargar(RegistroPage, true) },
  { path: "/recuperar-password", element: cargar(RecuperacionPasswordPage, true) },
  { path: "/restablecer-password", element: cargar(RestablecerPasswordPage, true) },
  { path: "/verificar-email", element: cargar(VerificarEmailPage, true) },
  { path: "/auth/callback", element: cargar(AuthCallbackPage, true) },

  // Páginas del panel de usuario (protegidas)
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/panel",
        element: cargar(PanelLayout, true),
        children: [
          { index: true, element: cargar(InicioPage) },
          { path: "catalogo-anime", element: cargar(CatalogoAnimePage) },
          { path: "catalogo-manga", element: cargar(CatalogoMangaPage) },
          { path: "listas-anime", element: cargar(ListasAnimePage) },
          { path: "listas-manga", element: cargar(ListasMangaPage) },
          { path: "listas-personalizadas", element: cargar(ListasPersonalizadasPage) },
          { path: "noticias", element: cargar(NoticiasPage) },
          { path: "noticias/:id", element: cargar(NoticiaDetallePage) },
          { path: "mis-titulos", element: cargar(MisTitulosPage) },
          { path: "mis-titulos/nuevo", element: cargar(TituloPropioFormPage) },
          { path: "mis-titulos/:id", element: cargar(TituloPropioPage) },
          { path: "mis-titulos/:id/editar", element: cargar(TituloPropioFormPage) },
          { path: "grupos", element: cargar(GruposPage) },
          { path: "grupos/:id", element: cargar(GrupoDetalladoPage) },
          { path: "configuracion", element: cargar(ConfiguracionPage) },
          { path: "anime/:id", element: cargar(AnimeDetalladoPage) },
          { path: "manga/:id", element: cargar(MangaDetalladoPage) },
          { path: "estado/:medio/:id", element: cargar(EstadoPage) },
          { path: "*", element: cargar(NotFoundPage) },
        ],
      },
    ],
  },
]);
