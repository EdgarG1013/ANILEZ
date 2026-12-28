import { Link } from "react-router-dom";
import { Heart, Trash2, GripVertical, Minus, Plus, ClipboardList } from "lucide-react";
import { useBiblioteca, ESTADOS_ANIME, ESTADOS_MANGA, type Entrada, type Estado } from "../../store/biblioteca";
import Select from "../ui/Select";

// ─── Fila de un título de la biblioteca ──────────────────────────────────────
// Compartida por las listas de anime/manga y las listas personalizadas, para que se vean
// y funcionen igual: progreso, estado, ficha de estado, favorito y quitar. Los cambios de
// estado/progreso/favorito se guardan en la entrada de la biblioteca.

interface FilaEntradaProps {
  entrada: Entrada;
  /** Posición en la vista (1-indexada) */
  posicion: number;
  total: number;
  /** Orden manual activo: muestra el asa de arrastre y el campo de posición */
  manual: boolean;
  onMoverA: (posicion: number) => void;
  onArrastrarInicio: () => void;
  onSoltar: () => void;
  onQuitar: () => void;
  /** Texto accesible del botón de quitar (p. ej. "Eliminar X de la biblioteca") */
  etiquetaQuitar: string;
}

export default function FilaEntrada({
  entrada: e,
  posicion,
  total,
  manual,
  onMoverA,
  onArrastrarInicio,
  onSoltar,
  onQuitar,
  etiquetaQuitar,
}: FilaEntradaProps) {
  const { actualizar } = useBiblioteca();
  const estados = e.medio === "anime" ? ESTADOS_ANIME : ESTADOS_MANGA;

  return (
    <li
      draggable={manual}
      onDragStart={onArrastrarInicio}
      onDragOver={ev => manual && ev.preventDefault()}
      onDrop={() => manual && onSoltar()}
      className="flex items-center gap-3 p-3 hover:bg-[#16141e] transition-colors"
    >
      {manual && (
        <>
          <GripVertical className="hidden sm:block w-4 h-4 text-[#8b82a8] shrink-0 cursor-grab" aria-hidden="true" />
          <input
            type="number"
            min={1}
            max={total}
            value={posicion}
            onChange={ev => onMoverA(Number(ev.target.value))}
            aria-label={`Posición de ${e.titulo}`}
            className="hidden sm:block w-14 h-9 bg-[#16141e] border border-[#2a2140] rounded-lg text-center text-sm text-[#f0eefa] focus:outline-none focus:border-[#946ed9]"
          />
        </>
      )}

      <img
        src={e.img}
        alt={`Portada de ${e.titulo}`}
        className="w-18 h-[100px] sm:w-12 sm:h-16 object-cover rounded-lg bg-[#1c1928] shrink-0"
      />

      <div className="flex-1 min-w-0">
        <Link
          to={e.medio === "anime" ? `/panel/anime/${e.id}` : `/panel/manga/${e.id}`}
          className="text-sm font-semibold truncate block hover:text-[#b08ee8] transition-colors"
          style={{ fontFamily: "'Oxanium', sans-serif" }}
        >
          {e.titulo}
        </Link>
        <p className="text-xs text-[#8b82a8]">
          {e.tipo} · guardado el {new Date(e.agregado).toLocaleDateString("es")}
        </p>
        {/* Controles en móvil: debajo del título, alineados a la derecha */}
        <div className="flex items-center justify-end gap-2 mt-4 sm:hidden">
          <Select
            valor={e.estado}
            onChange={v => actualizar(e.medio, e.id, { estado: v as Estado })}
            opciones={estados}
            className="w-36"
          />
          <Link
            to={`/panel/estado/${e.medio}/${e.id}`}
            aria-label={`Estado de ${e.titulo}`}
            className="w-9 h-9 rounded-lg border border-[#2a2140] flex items-center justify-center text-[#8b82a8] hover:text-[#b08ee8] hover:border-[#946ed9]/60 transition-colors"
          >
            <ClipboardList className="w-4 h-4" />
          </Link>
          <button
            onClick={() => actualizar(e.medio, e.id, { favorito: !e.favorito })}
            aria-label={e.favorito ? `Quitar ${e.titulo} de favoritos` : `Marcar ${e.titulo} como favorito`}
            aria-pressed={e.favorito}
            className="w-9 h-9 rounded-lg border border-[#2a2140] flex items-center justify-center text-[#8b82a8] hover:text-[#f0eefa]"
          >
            <Heart className={`w-4 h-4 ${e.favorito ? "fill-[#946ed9] text-[#946ed9]" : ""}`} />
          </button>
          <button
            onClick={onQuitar}
            aria-label={etiquetaQuitar}
            className="w-9 h-9 rounded-lg border border-[#2a2140] flex items-center justify-center text-[#8b82a8] hover:text-[#ff9aa8]"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Controles en desktop: a la derecha, en línea con el título */}
      <div className="hidden sm:flex items-center gap-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => actualizar(e.medio, e.id, { progreso: Math.max(0, e.progreso - 1) })}
            aria-label={`Restar progreso a ${e.titulo}`}
            className="w-8 h-8 rounded-lg border border-[#2a2140] text-[#8b82a8] hover:text-[#f0eefa] flex items-center justify-center"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-sm text-[#8b82a8] tabular-nums w-16 text-center">
            {e.progreso} / {e.total ?? "?"}
          </span>
          <button
            onClick={() => actualizar(e.medio, e.id, { progreso: e.progreso + 1 })}
            aria-label={`Sumar progreso a ${e.titulo}`}
            className="w-8 h-8 rounded-lg border border-[#2a2140] text-[#8b82a8] hover:text-[#f0eefa] flex items-center justify-center"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        <Select
          valor={e.estado}
          onChange={v => actualizar(e.medio, e.id, { estado: v as Estado })}
          opciones={estados}
          className="w-36"
        />
        <Link
          to={`/panel/estado/${e.medio}/${e.id}`}
          aria-label={`Estado de ${e.titulo}`}
          className="w-9 h-9 rounded-lg border border-[#2a2140] flex items-center justify-center text-[#8b82a8] hover:text-[#b08ee8] hover:border-[#946ed9]/60 transition-colors"
        >
          <ClipboardList className="w-4 h-4" />
        </Link>
        <button
          onClick={() => actualizar(e.medio, e.id, { favorito: !e.favorito })}
          aria-label={e.favorito ? `Quitar ${e.titulo} de favoritos` : `Marcar ${e.titulo} como favorito`}
          aria-pressed={e.favorito}
          className="w-9 h-9 rounded-lg border border-[#2a2140] flex items-center justify-center text-[#8b82a8] hover:text-[#f0eefa]"
        >
          <Heart className={`w-4 h-4 ${e.favorito ? "fill-[#946ed9] text-[#946ed9]" : ""}`} />
        </button>
        <button
          onClick={onQuitar}
          aria-label={etiquetaQuitar}
          className="w-9 h-9 rounded-lg border border-[#2a2140] flex items-center justify-center text-[#8b82a8] hover:text-[#ff9aa8]"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </li>
  );
}
