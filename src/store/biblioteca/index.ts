// Punto de entrada de la biblioteca: los componentes siguen importando desde "store/biblioteca".
export { BibliotecaProvider } from "./BibliotecaProvider";
export { useBiblioteca } from "./contexto";
export { ESTADOS_ANIME, ESTADOS_MANGA } from "./constantes";
export type {
  Entrada,
  Estado,
  EstadoAnime,
  EstadoManga,
  Grupo,
  ItemListaGrupo,
  ListaPersonalizada,
  ListaPersonal,
  ItemListaPersonal,
  Perfil,
  Preferencias,
} from "./tipos";
