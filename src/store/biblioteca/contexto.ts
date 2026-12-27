import { createContext, useContext } from "react";
import type { BibliotecaCtx } from "./tipos";

export const BibliotecaContexto = createContext<BibliotecaCtx | null>(null);

export function useBiblioteca(): BibliotecaCtx {
  const ctx = useContext(BibliotecaContexto);
  if (!ctx) throw new Error("useBiblioteca debe usarse dentro de <BibliotecaProvider>");
  return ctx;
}
