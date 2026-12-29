import { useState } from "react";
import { Star } from "lucide-react";
import type { CatalogoItem, Medio } from "../../api/catalogoService";
import { useBiblioteca } from "../../store/biblioteca";
import { useAuth } from "../../store/auth";

// ─── Calificación con estrellas en la cabecera del detalle ───────────────────
// Usa la misma puntuación (1–10) que la página de Estado. Si el título aún no está en la
// lista, calificarlo lo añade ya con esa nota. Tocar la estrella marcada quita la nota.

interface Props {
  medio: Medio;
  /** Datos del título para añadirlo a la lista si todavía no está */
  item: CatalogoItem;
  onRequiereLogin: () => void;
}

const ESTRELLAS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function CalificacionEstrellas({ medio, item, onRequiereLogin }: Props) {
  const { enBiblioteca, agregar, actualizar } = useBiblioteca();
  const { autenticado } = useAuth();
  const entrada = enBiblioteca(medio, item.id);
  const [hover, setHover] = useState(0);

  const actual = entrada?.puntuacion ?? 0;
  const mostrada = hover || actual;
  // Mientras se crea la entrada no tiene listaId; un cambio en ese momento no se guardaría
  const guardando = !!entrada && !entrada.listaId;

  const calificar = (n: number) => {
    if (!autenticado) {
      onRequiereLogin();
      return;
    }
    if (guardando) return;
    if (entrada) actualizar(medio, item.id, { puntuacion: actual === n ? 0 : n });
    else agregar(item, medio, undefined, n);
  };

  const texto = hover
    ? `${hover}/10`
    : actual
      ? `Tu nota: ${actual}/10`
      : "Calificar";

  return (
    <div className="flex items-center gap-2" aria-busy={guardando}>
      <div
        role="radiogroup"
        aria-label={`Tu calificación de ${item.title}`}
        className="flex items-center"
        onMouseLeave={() => setHover(0)}
      >
        {ESTRELLAS.map((n) => {
          const llena = n <= mostrada;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={actual === n}
              aria-label={`${n} de 10`}
              title={entrada ? undefined : "Al calificarlo se añade a tu lista"}
              disabled={guardando}
              onClick={() => calificar(n)}
              onMouseEnter={() => setHover(n)}
              onFocus={() => setHover(n)}
              onBlur={() => setHover(0)}
              className="w-6 h-8 flex items-center justify-center rounded-md cursor-pointer transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-yellow-400 disabled:cursor-wait"
            >
              <Star
                size={18}
                className={`transition-colors ${
                  llena
                    ? hover
                      ? "text-yellow-300 fill-yellow-300"
                      : "text-yellow-400 fill-yellow-400"
                    : "text-white/35"
                }`}
              />
            </button>
          );
        })}
      </div>
      <span className="text-xs text-white/70 tabular-nums whitespace-nowrap" aria-live="polite">
        {texto}
      </span>
    </div>
  );
}
