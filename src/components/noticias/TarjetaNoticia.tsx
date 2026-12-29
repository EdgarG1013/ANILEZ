import { Link } from "react-router-dom";
import { MessageSquare, Newspaper } from "lucide-react";
import type { NoticiaResumen } from "../../api/noticiasService";
import { fechaRelativa } from "./fecha";

// ─── Tarjeta de noticia del listado ──────────────────────────────────────────

export default function TarjetaNoticia({ noticia: n }: { noticia: NoticiaResumen }) {
  return (
    <Link
      to={`/panel/noticias/${n.id}`}
      className="group h-full flex flex-col bg-[#110f1a] border border-[#2a2140] rounded-2xl overflow-hidden hover:border-[#946ed9]/40 transition-colors"
    >
      <div className="aspect-[16/9] bg-[#1c1928] overflow-hidden shrink-0">
        {n.img ? (
          <img
            src={n.img}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#4a4360]">
            <Newspaper className="w-8 h-8" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="p-4 flex flex-col flex-1">
        {n.titulos && n.titulos.length > 0 && (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#946ed9] mb-1.5 line-clamp-1">
            {n.titulos.join(" · ")}
          </p>
        )}
        <h3
          lang="en"
          className="text-[15px] font-semibold leading-snug line-clamp-3 group-hover:text-[#b08ee8] transition-colors"
          style={{ fontFamily: "'Oxanium', sans-serif" }}
        >
          {n.titulo}
        </h3>
        {n.extracto && (
          <p lang="en" className="text-[13px] text-[#8b82a8] leading-relaxed mt-2 line-clamp-3">{n.extracto}</p>
        )}
        <div className="mt-auto pt-3 flex items-center gap-2 text-xs text-[#8b82a8]">
          <span className="truncate">{[n.autor, fechaRelativa(n.fecha)].filter(Boolean).join(" · ")}</span>
          {n.comentarios != null && n.comentarios > 0 && (
            <span className="ml-auto flex items-center gap-1 shrink-0" aria-label={`${n.comentarios} comentarios`}>
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" /> {n.comentarios}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function TarjetaNoticiaCargando() {
  return (
    <div className="bg-[#110f1a] border border-[#2a2140] rounded-2xl overflow-hidden" aria-hidden="true">
      <div className="aspect-[16/9] bg-[#16141e] animate-pulse" />
      <div className="p-4 space-y-2">
        <div className="h-4 rounded bg-[#16141e] animate-pulse" />
        <div className="h-4 w-2/3 rounded bg-[#16141e] animate-pulse" />
        <div className="h-3 w-1/3 rounded bg-[#16141e] animate-pulse mt-4" />
      </div>
    </div>
  );
}
