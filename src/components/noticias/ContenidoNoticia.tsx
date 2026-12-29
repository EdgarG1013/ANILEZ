import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { sanearNoticia } from "./sanearNoticia";

// ─── Cuerpo de una noticia (HTML saneado) ────────────────────────────────────

/** `respaldo`: imagen a mostrar arriba si el cuerpo no trae ninguna (la del listado) */
export default function ContenidoNoticia({ html, respaldo }: { html: string; respaldo: string | null }) {
  const navigate = useNavigate();
  const limpio = useMemo(() => sanearNoticia(html), [html]);

  // Los enlaces a fichas (data-interno) navegan dentro de la app sin recargar la página
  function alHacerClic(e: React.MouseEvent<HTMLDivElement>) {
    const enlace = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-interno]");
    if (!enlace || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(enlace.getAttribute("href")!);
  }

  return (
    <>
      {!limpio.tieneImagen && respaldo && (
        <img src={respaldo} alt="" className="max-w-full max-h-[360px] mx-auto rounded-2xl border border-[#2a2140] bg-[#1c1928] mb-6" />
      )}
      <div
        className="contenido-noticia"
        lang="en"
        onClick={alHacerClic}
        // Saneado con DOMPurify en sanearNoticia
        dangerouslySetInnerHTML={{ __html: limpio.html }}
      />
    </>
  );
}
