import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, Minus, Plus, X } from "lucide-react";

// ─── Piezas de formulario del asistente de títulos propios ───────────────────
// Mismo estilo oscuro que el resto del panel. Todas son controladas: el estado vive en el formulario.

import { claseEntrada } from "./estilos";

interface CampoProps {
  etiqueta: string;
  htmlFor?: string;
  ayuda?: ReactNode;
  error?: string;
  opcional?: boolean;
  contador?: { actual: number; max: number };
  children: ReactNode;
  className?: string;
}

export function Campo({ etiqueta, htmlFor, ayuda, error, opcional, contador, children, className = "" }: CampoProps) {
  return (
    <div className={`flex flex-col gap-1.5 min-w-0 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-[#c4bbd8]">
          {etiqueta}
          {opcional && <span className="ml-1.5 text-[11px] font-normal text-[#6f6886]">opcional</span>}
        </label>
        {contador && (
          <span className={`text-[11px] tabular-nums ${contador.actual > contador.max ? "text-red-400" : "text-[#6f6886]"}`}>
            {contador.actual.toLocaleString("es")}/{contador.max.toLocaleString("es")}
          </span>
        )}
      </div>
      {children}
      {error ? (
        <p className="text-red-400 text-xs" role="alert">{error}</p>
      ) : (
        ayuda && <p className="text-[#6f6886] text-xs leading-relaxed">{ayuda}</p>
      )}
    </div>
  );
}

// ─── Número con botones − / + ────────────────────────────────────────────────

interface CampoNumeroProps {
  id?: string;
  valor: number | null;
  onChange: (v: number | null) => void;
  min?: number;
  max?: number;
  paso?: number;
  decimales?: boolean;
  placeholder?: string;
  sufijo?: string;
  error?: boolean;
  etiquetaAccesible?: string;
  /** Valor con el que empiezan − y + si el campo está vacío (p. ej. el año actual) */
  inicial?: number;
}

export function CampoNumero({
  id, valor, onChange, min = 0, max = 100000, paso = 1, decimales, placeholder = "—", sufijo, error, etiquetaAccesible, inicial,
}: CampoNumeroProps) {
  // Texto local para poder escribir "7." o "7,5" sin que el número lo borre a medio camino
  const [texto, setTexto] = useState(valor?.toString() ?? "");
  const aNumero = (t: string) => {
    const n = Number(t.replace(",", "."));
    return t.trim() === "" || Number.isNaN(n) ? null : n;
  };
  const mostrado = aNumero(texto) === valor ? texto : (valor?.toString() ?? "");

  const fijar = (n: number | null) => {
    const v = n == null ? null : Math.min(max, Math.max(min, decimales ? Math.round(n * 100) / 100 : Math.round(n)));
    setTexto(v?.toString() ?? "");
    onChange(v);
  };

  const boton = "w-9 h-9 shrink-0 rounded-lg flex items-center justify-center text-[#8b82a8] hover:text-[#f0eefa] hover:bg-[#1c1928] disabled:opacity-30 disabled:hover:bg-transparent transition-colors";

  return (
    <div className={`flex items-center gap-1 h-11 bg-[#0d0b16] border rounded-xl px-1 transition-colors focus-within:border-[#946ed9] ${error ? "border-red-500/60" : "border-[#2a2140]"}`}>
      <button type="button" className={boton} onClick={() => fijar(valor == null ? (inicial ?? min) : valor - paso)} disabled={valor != null && valor <= min} aria-label="Restar">
        <Minus className="w-4 h-4" />
      </button>
      <input
        id={id}
        type="text"
        inputMode={decimales ? "decimal" : "numeric"}
        value={mostrado}
        placeholder={placeholder}
        aria-label={etiquetaAccesible}
        onChange={e => {
          const t = e.target.value.replace(decimales ? /[^\d.,]/g : /\D/g, "");
          setTexto(t);
          const n = aNumero(t);
          onChange(n == null ? null : Math.min(max, n));
        }}
        onBlur={() => fijar(aNumero(texto) ?? valor)}
        onKeyDown={e => {
          if (e.key === "ArrowUp") { e.preventDefault(); fijar(valor == null ? (inicial ?? min) : valor + paso); }
          if (e.key === "ArrowDown" && valor != null) { e.preventDefault(); fijar(valor - paso); }
        }}
        className="flex-1 min-w-0 bg-transparent text-center text-sm text-[#f0eefa] tabular-nums placeholder:text-[#4a4360] focus:outline-none"
      />
      {sufijo && <span className="text-xs text-[#6f6886] pr-1 shrink-0">{sufijo}</span>}
      <button type="button" className={boton} onClick={() => fijar(valor == null ? (inicial ?? min) : valor + paso)} disabled={valor != null && valor >= max} aria-label="Sumar">
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}

// ─── Chips de selección única (con opción "Otro") ────────────────────────────

interface SelectorChipsProps {
  opciones: string[];
  valor: string;
  onChange: (v: string) => void;
  permitirOtro?: boolean;
  etiquetaGrupo: string;
  maxOtro?: number;
}

export function SelectorChips({ opciones, valor, onChange, permitirOtro = true, etiquetaGrupo, maxOtro = 40 }: SelectorChipsProps) {
  const [escribiendo, setEscribiendo] = useState(false);
  const [otro, setOtro] = useState("");
  const personalizado = valor && !opciones.includes(valor) ? valor : "";

  const confirmarOtro = () => {
    const v = otro.trim();
    if (v) onChange(v);
    setOtro("");
    setEscribiendo(false);
  };

  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={etiquetaGrupo}>
      {[...opciones, ...(personalizado ? [personalizado] : [])].map(o => (
        <Chip key={o} activo={valor === o} onClick={() => onChange(valor === o ? "" : o)} rol="radio">
          {o}
        </Chip>
      ))}
      {permitirOtro &&
        (escribiendo ? (
          <span className="inline-flex items-center gap-1 h-9 pl-3 pr-1 rounded-xl border border-[#946ed9] bg-[#0d0b16]">
            <input
              autoFocus
              value={otro}
              maxLength={maxOtro}
              onChange={e => setOtro(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") { e.preventDefault(); confirmarOtro(); }
                if (e.key === "Escape") { setOtro(""); setEscribiendo(false); }
              }}
              onBlur={confirmarOtro}
              placeholder="Escribe y pulsa Enter"
              aria-label={`${etiquetaGrupo}: otro valor`}
              className="w-40 bg-transparent text-sm text-[#f0eefa] placeholder:text-[#4a4360] focus:outline-none"
            />
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setEscribiendo(true)}
            className="h-9 px-3 rounded-xl border border-dashed border-[#3a3150] text-sm text-[#8b82a8] hover:text-[#f0eefa] hover:border-[#946ed9]/60 inline-flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Otro
          </button>
        ))}
    </div>
  );
}

export function Chip({
  activo, onClick, children, rol = "checkbox",
}: { activo: boolean; onClick: () => void; children: ReactNode; rol?: "radio" | "checkbox" }) {
  return (
    <button
      type="button"
      role={rol}
      aria-checked={activo}
      onClick={onClick}
      className={`h-9 px-3 rounded-xl border text-sm inline-flex items-center gap-1.5 transition-colors ${
        activo
          ? "border-[#946ed9] bg-[#946ed9]/15 text-[#f0eefa]"
          : "border-[#2a2140] bg-[#16141e] text-[#c4bbd8] hover:border-[#946ed9]/50"
      }`}
    >
      {activo && <Check className="w-3.5 h-3.5 text-[#b08ee8]" />}
      {children}
    </button>
  );
}

// ─── Etiquetas libres con sugerencias (géneros, autores) ─────────────────────

interface EntradaEtiquetasProps {
  id?: string;
  valores: string[];
  onChange: (v: string[]) => void;
  sugerencias?: string[];
  placeholder: string;
  max: number;
  maxLargo?: number;
}

export function EntradaEtiquetas({ id, valores, onChange, sugerencias = [], placeholder, max, maxLargo = 40 }: EntradaEtiquetasProps) {
  const [texto, setTexto] = useState("");
  const lleno = valores.length >= max;
  const tiene = (v: string) => valores.some(x => x.toLowerCase() === v.toLowerCase());

  const agregar = (v: string) => {
    const limpio = v.trim().slice(0, maxLargo);
    if (!limpio || tiene(limpio) || lleno) return;
    onChange([...valores, limpio]);
  };
  const alPresionar = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      agregar(texto);
      setTexto("");
    } else if (e.key === "Backspace" && !texto && valores.length) {
      onChange(valores.slice(0, -1));
    }
  };
  const restantes = sugerencias.filter(s => !tiene(s));

  return (
    <div className="space-y-2.5">
      <div className="min-h-11 flex flex-wrap items-center gap-1.5 bg-[#0d0b16] border border-[#2a2140] rounded-xl px-2 py-1.5 focus-within:border-[#946ed9] transition-colors">
        {valores.map(v => (
          <span key={v} className="inline-flex items-center gap-1 h-7 pl-2.5 pr-1 rounded-lg bg-[#946ed9]/15 text-[#e6defa] text-[13px]">
            {v}
            <button
              type="button"
              onClick={() => onChange(valores.filter(x => x !== v))}
              aria-label={`Quitar ${v}`}
              className="w-5 h-5 rounded-md flex items-center justify-center text-[#b08ee8] hover:bg-[#946ed9]/25"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={texto}
          onChange={e => setTexto(e.target.value)}
          onKeyDown={alPresionar}
          onBlur={() => { agregar(texto); setTexto(""); }}
          placeholder={lleno ? `Máximo ${max}` : valores.length ? "Añadir otro…" : placeholder}
          disabled={lleno}
          maxLength={maxLargo}
          className="flex-1 min-w-[8rem] h-8 bg-transparent px-1.5 text-sm text-[#f0eefa] placeholder:text-[#4a4360] focus:outline-none"
        />
      </div>
      {restantes.length > 0 && !lleno && (
        <div className="flex flex-wrap gap-1.5" aria-label="Sugerencias">
          {restantes.map(s => (
            <button
              key={s}
              type="button"
              onClick={() => agregar(s)}
              className="h-7 px-2.5 rounded-lg border border-[#2a2140] text-xs text-[#8b82a8] hover:text-[#f0eefa] hover:border-[#946ed9]/50 inline-flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" /> {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Lista ordenable de textos (openings, endings) ───────────────────────────

interface ListaTextosProps {
  valores: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
  max: number;
  etiqueta: string;
}

export function ListaTextos({ valores, onChange, placeholder, max, etiqueta }: ListaTextosProps) {
  const [texto, setTexto] = useState("");
  const idEntrada = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const agregar = () => {
    const v = texto.trim().slice(0, 200);
    if (!v || valores.length >= max) return;
    onChange([...valores, v]);
    setTexto("");
    entrada.current?.focus();
  };
  const mover = (i: number, d: -1 | 1) => {
    const copia = [...valores];
    [copia[i], copia[i + d]] = [copia[i + d], copia[i]];
    onChange(copia);
  };
  const botonMini = "w-8 h-8 rounded-lg flex items-center justify-center text-[#8b82a8] hover:text-[#f0eefa] hover:bg-[#1c1928] disabled:opacity-25 disabled:hover:bg-transparent";

  return (
    <div className="space-y-2">
      {valores.length > 0 && (
        <ol className="space-y-1.5">
          {valores.map((v, i) => (
            <li key={`${i}-${v}`} className="flex items-center gap-2 pl-3 pr-1 py-1 rounded-xl bg-[#16141e] border border-[#2a2140]">
              <span className="text-xs text-[#946ed9] font-semibold tabular-nums w-5">{i + 1}</span>
              <input
                value={v}
                maxLength={200}
                onChange={e => onChange(valores.map((x, j) => (j === i ? e.target.value : x)))}
                aria-label={`${etiqueta} ${i + 1}`}
                className="flex-1 min-w-0 h-8 bg-transparent text-sm text-[#f0eefa] focus:outline-none"
              />
              <button type="button" className={botonMini} onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir"><ArrowUp className="w-3.5 h-3.5" /></button>
              <button type="button" className={botonMini} onClick={() => mover(i, 1)} disabled={i === valores.length - 1} aria-label="Bajar"><ArrowDown className="w-3.5 h-3.5" /></button>
              <button type="button" className={botonMini} onClick={() => onChange(valores.filter((_, j) => j !== i))} aria-label="Quitar"><X className="w-3.5 h-3.5" /></button>
            </li>
          ))}
        </ol>
      )}
      {valores.length < max && (
        <div className="flex gap-2">
          <label htmlFor={idEntrada} className="sr-only">{`Añadir ${etiqueta.toLowerCase()}`}</label>
          <input
            id={idEntrada}
            ref={entrada}
            value={texto}
            onChange={e => setTexto(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); agregar(); } }}
            placeholder={placeholder}
            maxLength={200}
            className={claseEntrada()}
          />
          <button
            type="button"
            onClick={agregar}
            disabled={!texto.trim()}
            className="h-11 px-4 shrink-0 rounded-xl border border-[#2a2140] text-sm font-semibold text-[#c4bbd8] hover:border-[#946ed9]/60 disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Añadir
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Interruptor ─────────────────────────────────────────────────────────────

export function Interruptor({ activo, onChange, etiqueta }: { activo: boolean; onChange: (v: boolean) => void; etiqueta: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      onClick={() => onChange(!activo)}
      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${activo ? "bg-[#946ed9]" : "bg-[#2a2140]"}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${activo ? "translate-x-5" : ""}`} />
    </button>
  );
}
