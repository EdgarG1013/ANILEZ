import { ImageIcon, Star } from "lucide-react";
import { completitud, pasosPara, type Formulario, type IdPaso } from "./formulario";

// ─── Vista previa en vivo y avance de la ficha ───────────────────────────────

export function MedidorCompletitud({ porcentaje, compacto }: { porcentaje: number; compacto?: boolean }) {
  return (
    <div className={compacto ? "flex items-center gap-2" : ""}>
      {!compacto && (
        <div className="flex items-baseline justify-between mb-1.5">
          <span className="text-xs text-[#8b82a8]">Ficha completa</span>
          <span className="text-sm font-semibold text-[#f0eefa] tabular-nums">{porcentaje}%</span>
        </div>
      )}
      <div
        className={`${compacto ? "w-20" : "w-full"} h-1.5 rounded-full bg-[#16141e] overflow-hidden`}
        role="progressbar"
        aria-valuenow={porcentaje}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Qué tan completa está la ficha"
      >
        <div className="h-full rounded-full bg-gradient-to-r from-[#7c4dca] to-[#b08ee8] transition-all duration-500" style={{ width: `${porcentaje}%` }} />
      </div>
      {compacto && <span className="text-xs text-[#8b82a8] tabular-nums">{porcentaje}%</span>}
    </div>
  );
}

export default function VistaPrevia({ f, onIrAPaso }: { f: Formulario; onIrAPaso: (p: IdPaso) => void }) {
  const { porcentaje, pendientes } = completitud(f);
  const fondo = f.banner || f.img;
  const nombres = Object.fromEntries(pasosPara(f.medio).map(p => [p.id, p.titulo]));
  const total = f.medio === "anime" ? f.eps : f.capitulos;
  const detalle = [
    f.tipo,
    f.year,
    total ? `${total} ${f.medio === "anime" ? "eps." : "caps."}` : null,
    f.medio === "anime" ? f.estudio.trim() : f.autores[0],
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      <p className="text-[11px] uppercase tracking-wider text-[#6f6886]">Vista previa</p>
      <div className="rounded-2xl overflow-hidden border border-[#2a2140] bg-[#110f1a]">
        <div className="relative h-28 bg-[#16141e]">
          {fondo && <img src={fondo} alt="" className="absolute inset-0 w-full h-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-[#110f1a] via-[#110f1a]/50 to-transparent" />
        </div>
        <div className="px-4 pb-4 -mt-14 relative">
          <div className="w-20 aspect-[2/3] rounded-xl overflow-hidden border border-[#2a2140] bg-[#0d0b16] shadow-xl flex items-center justify-center">
            {f.img ? <img src={f.img} alt="" className="w-full h-full object-cover" /> : <ImageIcon className="w-6 h-6 text-[#3a3150]" />}
          </div>
          <div className="flex flex-wrap gap-1.5 mt-3 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-[#946ed9]/15 text-[#b08ee8]">{f.medio}</span>
            {f.estadoEmision && <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#16141e] text-[#c4bbd8]">{f.estadoEmision}</span>}
          </div>
          <p className={`font-semibold leading-snug break-words ${f.titulo.trim() ? "text-[#f0eefa]" : "text-[#4a4360]"}`} style={{ fontFamily: "'Oxanium', sans-serif" }}>
            {f.titulo.trim() || "Sin título"}
          </p>
          {f.tituloIngles.trim() && <p className="text-xs text-[#8b82a8] mt-0.5 truncate">{f.tituloIngles}</p>}
          {detalle.length > 0 && <p className="text-xs text-[#8b82a8] mt-2">{detalle.join(" · ")}</p>}
          {f.score != null && f.score > 0 && (
            <p className="text-xs text-[#c4bbd8] mt-1.5 flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" /> {f.score}
            </p>
          )}
          {f.generos.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-3">
              {f.generos.slice(0, 4).map(g => (
                <span key={g} className="text-[11px] px-2 py-0.5 rounded-full border border-[#2a2140] text-[#c4bbd8]">{g}</span>
              ))}
              {f.generos.length > 4 && <span className="text-[11px] px-1 py-0.5 text-[#8b82a8]">+{f.generos.length - 4}</span>}
            </div>
          )}
          {f.sinopsis.trim() && <p className="text-xs text-[#8b82a8] mt-3 line-clamp-3 leading-relaxed">{f.sinopsis}</p>}
        </div>
      </div>

      <div className="rounded-2xl border border-[#2a2140] bg-[#110f1a] p-4">
        <MedidorCompletitud porcentaje={porcentaje} />
        {pendientes.length > 0 ? (
          <>
            <p className="text-xs text-[#8b82a8] mt-4 mb-2">Te falta, si quieres completarlo:</p>
            <ul className="flex flex-wrap gap-1.5">
              {pendientes.map(p => (
                <li key={p.etiqueta}>
                  <button
                    type="button"
                    onClick={() => onIrAPaso(p.paso)}
                    title={`Ir a «${nombres[p.paso]}»`}
                    className="text-[11px] px-2 py-1 rounded-lg bg-[#16141e] text-[#c4bbd8] hover:text-[#f0eefa] hover:bg-[#1c1928] transition-colors"
                  >
                    {p.etiqueta}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-xs text-[#b08ee8] mt-3">¡Ficha completa! Queda igual que las del catálogo.</p>
        )}
      </div>
    </div>
  );
}
