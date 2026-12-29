import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { extraerMensajeError } from "../../api/errores";

// ─── Crear o editar una lista personalizada ──────────────────────────────────

const MAX_NOMBRE = 60;
const MAX_DESCRIPCION = 200;

interface ListaPersonalModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Si se pasa, el modal edita esa lista; si no, crea una nueva */
  inicial?: { nombre: string; descripcion: string };
  onGuardar: (datos: { nombre: string; descripcion: string }) => Promise<void>;
}

export default function ListaPersonalModal(props: ListaPersonalModalProps) {
  // El contenido se monta solo mientras está abierto: cada apertura arranca con los
  // valores iniciales, sin tener que reiniciar el estado en un efecto
  return props.isOpen ? <Contenido {...props} /> : null;
}

function Contenido({ onClose, inicial, onGuardar }: ListaPersonalModalProps) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? "");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const editando = Boolean(inicial);

  useEffect(() => {
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !guardando) onClose();
    };
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [guardando, onClose]);

  const nombreLimpio = nombre.trim();

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    if (!nombreLimpio || guardando) return;
    setGuardando(true);
    setError(null);
    try {
      await onGuardar({ nombre: nombreLimpio, descripcion: descripcion.trim() });
      onClose();
    } catch (err) {
      setError(extraerMensajeError(err, "No se pudo guardar la lista. Inténtalo de nuevo."));
      setGuardando(false);
    }
  }

  const campo =
    "w-full bg-[#16141e] border border-[#2a2140] rounded-xl px-3.5 text-sm text-[#f0eefa] placeholder:text-[#4a4360] focus:outline-none focus:border-[#946ed9] transition-colors";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(6,5,14,0.7)", backdropFilter: "blur(4px)" }}
      onClick={e => e.target === e.currentTarget && !guardando && onClose()}
    >
      <form
        onSubmit={enviar}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lista-personal-titulo"
        className="bg-[#110f1a] rounded-2xl max-w-md w-full border border-[#2a2140] p-6"
        style={{ boxShadow: "0 25px 60px rgba(0,0,0,0.6)" }}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 id="lista-personal-titulo" className="text-lg font-semibold text-[#f0eefa]" style={{ fontFamily: "'Oxanium', sans-serif" }}>
            {editando ? "Editar lista" : "Nueva lista"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-lg border border-[#2a2140] text-[#8b82a8] hover:text-[#f0eefa] flex items-center justify-center disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="lista-personal-nombre" className="text-[13px] font-medium text-[#c4bbd8]">Nombre</label>
              <span className="text-[11px] tabular-nums text-[#8b82a8]">{nombre.length}/{MAX_NOMBRE}</span>
            </div>
            <input
              autoFocus
              id="lista-personal-nombre"
              value={nombre}
              onChange={e => setNombre(e.target.value)}
              maxLength={MAX_NOMBRE}
              placeholder="Para ver en vacaciones"
              className={`${campo} h-11`}
              required
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="lista-personal-descripcion" className="text-[13px] font-medium text-[#c4bbd8]">
                Descripción <span className="text-[#8b82a8] font-normal">(opcional)</span>
              </label>
              <span className="text-[11px] tabular-nums text-[#8b82a8]">{descripcion.length}/{MAX_DESCRIPCION}</span>
            </div>
            <textarea
              id="lista-personal-descripcion"
              value={descripcion}
              onChange={e => setDescripcion(e.target.value)}
              maxLength={MAX_DESCRIPCION}
              rows={3}
              placeholder="¿De qué trata esta lista?"
              className={`${campo} py-2.5 resize-none`}
            />
          </div>

          {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
        </div>

        <div className="flex gap-3 mt-6">
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            className="flex-1 h-11 border border-[#2a2140] text-[#f0eefa] rounded-xl hover:bg-[#16141e] transition-colors disabled:opacity-50 text-sm font-semibold"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!nombreLimpio || guardando}
            className="flex-1 h-11 rounded-xl text-white text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-40 flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #946ed9, #7c4dca)" }}
          >
            {guardando
              ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : editando ? "Guardar cambios" : "Crear lista"}
          </button>
        </div>
      </form>
    </div>
  );
}
