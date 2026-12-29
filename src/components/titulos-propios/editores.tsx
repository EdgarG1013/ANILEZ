import { useState } from "react";
import { ArrowDown, ArrowUp, CalendarDays, ListOrdered, Plus, Trash2, UserPlus, Wand2, X } from "lucide-react";
import type { Medio } from "../../api/catalogoService";
import { Campo, CampoNumero, SelectorChips } from "./campos";
import { claseEntrada } from "./estilos";
import SelectorImagen from "./SelectorImagen";
import {
  nombreDeSitio, normalizarUrl, nuevaClave, ROLES,
  type EnlaceForm, type EpisodioForm, type Errores, type PersonajeForm,
} from "./formulario";

// ─── Editores de filas repetibles: personajes, episodios y enlaces ───────────

const botonMini =
  "w-8 h-8 rounded-lg flex items-center justify-center text-[#8b82a8] hover:text-[#f0eefa] hover:bg-[#1c1928] disabled:opacity-25 disabled:hover:bg-transparent transition-colors";
const botonSecundario =
  "h-10 px-4 rounded-xl border border-[#2a2140] text-sm font-semibold text-[#c4bbd8] hover:border-[#946ed9]/60 hover:text-[#f0eefa] inline-flex items-center gap-2 transition-colors disabled:opacity-40";

function mover<T>(lista: T[], i: number, d: -1 | 1): T[] {
  const copia = [...lista];
  [copia[i], copia[i + d]] = [copia[i + d], copia[i]];
  return copia;
}

// ─── Personajes ──────────────────────────────────────────────────────────────

const MAX_PERSONAJES = 60;

export function EditorPersonajes({
  personajes, onChange, medio, errores,
}: { personajes: PersonajeForm[]; onChange: (p: PersonajeForm[]) => void; medio: Medio; errores: Errores }) {
  const [nuevo, setNuevo] = useState<string | null>(null);
  const cambiar = (i: number, cambios: Partial<PersonajeForm>) =>
    onChange(personajes.map((p, j) => (j === i ? { ...p, ...cambios } : p)));
  const agregar = () => {
    const clave = nuevaClave();
    setNuevo(clave);
    onChange([...personajes, { clave, nombre: "", rol: personajes.length < 2 ? "Principal" : "Secundario", img: "", seiyuu: "" }]);
  };

  return (
    <div className="space-y-3">
      {personajes.length === 0 && (
        <p className="text-sm text-[#8b82a8] bg-[#0d0b16] border border-dashed border-[#2a2140] rounded-2xl px-4 py-6 text-center">
          Aún no hay personajes. Añade a los protagonistas primero: los dos primeros quedan como principales.
        </p>
      )}
      {personajes.map((p, i) => (
        <div key={p.clave} className="rounded-2xl border border-[#2a2140] bg-[#0d0b16] p-3 sm:p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#946ed9] uppercase tracking-wider">Personaje {i + 1}</span>
            <div className="flex">
              <button type="button" className={botonMini} onClick={() => onChange(mover(personajes, i, -1))} disabled={i === 0} aria-label="Subir personaje"><ArrowUp className="w-3.5 h-3.5" /></button>
              <button type="button" className={botonMini} onClick={() => onChange(mover(personajes, i, 1))} disabled={i === personajes.length - 1} aria-label="Bajar personaje"><ArrowDown className="w-3.5 h-3.5" /></button>
              <button type="button" className={`${botonMini} hover:!text-red-400`} onClick={() => onChange(personajes.filter((_, j) => j !== i))} aria-label={`Quitar ${p.nombre || "personaje"}`}><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="shrink-0">
              <SelectorImagen etiqueta="Foto" forma="avatar" valor={p.img} onChange={img => cambiar(i, { img })} error={errores[`personajes.${i}.img`]} opcional />
            </div>
            <div className="flex-1 min-w-0 grid gap-3">
              <div className={`grid gap-3 ${medio === "anime" ? "sm:grid-cols-2" : ""}`}>
                <Campo etiqueta="Nombre" htmlFor={`pj-${p.clave}`} error={errores[`personajes.${i}.nombre`]}>
                  <input
                    id={`pj-${p.clave}`}
                    autoFocus={nuevo === p.clave}
                    value={p.nombre}
                    maxLength={100}
                    onChange={e => cambiar(i, { nombre: e.target.value })}
                    placeholder="Nombre del personaje"
                    className={claseEntrada(Boolean(errores[`personajes.${i}.nombre`]))}
                  />
                </Campo>
                {medio === "anime" && (
                  <Campo etiqueta="Voz (seiyuu)" htmlFor={`sy-${p.clave}`} opcional>
                    <input
                      id={`sy-${p.clave}`}
                      value={p.seiyuu}
                      maxLength={100}
                      onChange={e => cambiar(i, { seiyuu: e.target.value })}
                      placeholder="Quién le pone la voz"
                      className={claseEntrada()}
                    />
                  </Campo>
                )}
              </div>
              <Campo etiqueta="Rol">
                <SelectorChips opciones={ROLES} valor={p.rol} onChange={rol => cambiar(i, { rol })} etiquetaGrupo={`Rol de ${p.nombre || "este personaje"}`} />
              </Campo>
            </div>
          </div>
        </div>
      ))}
      {personajes.length < MAX_PERSONAJES && (
        <button type="button" onClick={agregar} className={botonSecundario}>
          <UserPlus className="w-4 h-4" /> Añadir personaje
        </button>
      )}
    </div>
  );
}

// ─── Episodios ───────────────────────────────────────────────────────────────

const MAX_EPISODIOS = 3000;
const VISIBLES = 25;

/** Fecha YYYY-MM-DD sumando días, sin desfases por zona horaria */
function sumarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

export function EditorEpisodios({
  episodios, onChange, totalFicha, onUsarComoTotal,
}: {
  episodios: EpisodioForm[];
  onChange: (e: EpisodioForm[]) => void;
  totalFicha: number | null;
  onUsarComoTotal: (n: number) => void;
}) {
  const [cantidad, setCantidad] = useState<number | null>(null);
  const [primeraFecha, setPrimeraFecha] = useState("");
  const [cada, setCada] = useState<"7" | "1" | "0">("7");
  const [verTodos, setVerTodos] = useState(false);
  const [confirmarVaciar, setConfirmarVaciar] = useState(false);

  const ultimo = episodios.reduce((m, e) => Math.max(m, e.num), 0);
  const sugerida = totalFicha && totalFicha > ultimo ? totalFicha - ultimo : 12;
  const aGenerar = Math.min(cantidad ?? sugerida, MAX_EPISODIOS - episodios.length);

  function generar() {
    const nuevos = Array.from({ length: aGenerar }, (_, i) => ({
      clave: nuevaClave(),
      num: ultimo + i + 1,
      titulo: "",
      fecha: primeraFecha && cada !== "0" ? sumarDias(primeraFecha, i * Number(cada)) : primeraFecha && i === 0 ? primeraFecha : "",
    }));
    onChange([...episodios, ...nuevos]);
    setCantidad(null);
    if (primeraFecha && cada !== "0") setPrimeraFecha(sumarDias(primeraFecha, aGenerar * Number(cada)));
  }

  const cambiar = (clave: string, cambios: Partial<EpisodioForm>) =>
    onChange(episodios.map(e => (e.clave === clave ? { ...e, ...cambios } : e)));
  const visibles = verTodos ? episodios : episodios.slice(0, VISIBLES);

  return (
    <div className="space-y-4">
      {/* Generador */}
      <div className="rounded-2xl border border-[#946ed9]/30 bg-[#946ed9]/[0.06] p-4">
        <p className="text-sm font-semibold text-[#f0eefa] flex items-center gap-2 mb-1">
          <Wand2 className="w-4 h-4 text-[#b08ee8]" /> Crear episodios de una vez
        </p>
        <p className="text-xs text-[#8b82a8] mb-4">
          Genera la lista numerada y, si quieres, con fechas de estreno. Después solo rellenas los títulos.
        </p>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,9rem)_minmax(0,11rem)_1fr] items-end">
          <Campo etiqueta="Cantidad">
            <CampoNumero valor={cantidad ?? sugerida} onChange={setCantidad} min={1} max={MAX_EPISODIOS} etiquetaAccesible="Cantidad de episodios a crear" />
          </Campo>
          <Campo etiqueta="Estreno del primero" htmlFor="ep-fecha" opcional>
            <input id="ep-fecha" type="date" value={primeraFecha} onChange={e => setPrimeraFecha(e.target.value)} className={`${claseEntrada()} [color-scheme:dark]`} />
          </Campo>
          <Campo etiqueta="Uno cada">
            <SelectorChips
              opciones={["Semana", "Día", "Sin fechas"]}
              valor={{ "7": "Semana", "1": "Día", "0": "Sin fechas" }[cada]}
              onChange={v => setCada(v === "Día" ? "1" : v === "Sin fechas" ? "0" : "7")}
              permitirOtro={false}
              etiquetaGrupo="Frecuencia de estreno"
            />
          </Campo>
        </div>
        <button
          type="button"
          onClick={generar}
          disabled={aGenerar < 1}
          className="mt-4 h-10 px-4 rounded-xl bg-[#946ed9] text-white text-sm font-semibold hover:bg-[#b08ee8] disabled:opacity-40 inline-flex items-center gap-2"
        >
          <ListOrdered className="w-4 h-4" />
          {episodios.length ? `Añadir episodios ${ultimo + 1} al ${ultimo + aGenerar}` : `Crear episodios 1 al ${aGenerar}`}
        </button>
      </div>

      {totalFicha != null && episodios.length > 0 && totalFicha !== episodios.length && (
        <p className="text-xs text-[#c4bbd8] bg-[#16141e] border border-[#2a2140] rounded-xl px-3 py-2.5 flex flex-wrap items-center gap-2">
          La lista tiene {episodios.length} episodios y en la ficha técnica pusiste {totalFicha}.
          <button type="button" onClick={() => onUsarComoTotal(episodios.length)} className="text-[#b08ee8] font-semibold hover:text-[#f0eefa]">
            Usar {episodios.length} como total
          </button>
        </p>
      )}

      {episodios.length > 0 && (
        <div className="rounded-2xl border border-[#2a2140] overflow-hidden">
          <div className="hidden sm:grid grid-cols-[4.5rem_1fr_10.5rem_2.5rem] gap-2 px-3 py-2 bg-[#16141e] text-[11px] uppercase tracking-wider text-[#6f6886]">
            <span>N.º</span><span>Título</span><span>Estreno</span><span />
          </div>
          <ul className="divide-y divide-[#2a2140]">
            {visibles.map(e => (
              <li key={e.clave} className="grid grid-cols-[4.5rem_1fr_2.5rem] sm:grid-cols-[4.5rem_1fr_10.5rem_2.5rem] gap-2 px-3 py-2 items-center">
                <input
                  value={e.num}
                  inputMode="numeric"
                  onChange={ev => cambiar(e.clave, { num: Math.min(100000, Number(ev.target.value.replace(/\D/g, "")) || 0) })}
                  aria-label="Número de episodio"
                  className="h-9 w-full rounded-lg bg-[#16141e] border border-[#2a2140] text-center text-sm text-[#b08ee8] font-semibold tabular-nums focus:outline-none focus:border-[#946ed9]"
                />
                <input
                  value={e.titulo}
                  maxLength={200}
                  onChange={ev => cambiar(e.clave, { titulo: ev.target.value })}
                  placeholder={`Episodio ${e.num}`}
                  aria-label={`Título del episodio ${e.num}`}
                  className="h-9 w-full min-w-0 rounded-lg bg-transparent border border-transparent hover:border-[#2a2140] px-2 text-sm text-[#f0eefa] placeholder:text-[#4a4360] focus:outline-none focus:border-[#946ed9] focus:bg-[#0d0b16]"
                />
                <input
                  type="date"
                  value={/^\d{4}-\d{2}-\d{2}$/.test(e.fecha) ? e.fecha : ""}
                  onChange={ev => cambiar(e.clave, { fecha: ev.target.value })}
                  aria-label={`Estreno del episodio ${e.num}`}
                  className="hidden sm:block h-9 w-full rounded-lg bg-transparent border border-transparent hover:border-[#2a2140] px-2 text-sm text-[#c4bbd8] [color-scheme:dark] focus:outline-none focus:border-[#946ed9]"
                />
                <button type="button" className={`${botonMini} hover:!text-red-400`} onClick={() => onChange(episodios.filter(x => x.clave !== e.clave))} aria-label={`Quitar episodio ${e.num}`}>
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
          {episodios.length > VISIBLES && (
            <button type="button" onClick={() => setVerTodos(v => !v)} className="w-full py-2.5 text-sm text-[#b08ee8] hover:bg-[#16141e] border-t border-[#2a2140]">
              {verTodos ? "Mostrar menos" : `Mostrar los ${episodios.length} episodios`}
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {episodios.length < MAX_EPISODIOS && (
          <button
            type="button"
            className={botonSecundario}
            onClick={() => onChange([...episodios, { clave: nuevaClave(), num: ultimo + 1, titulo: "", fecha: "" }])}
          >
            <Plus className="w-4 h-4" /> Añadir un episodio
          </button>
        )}
        {episodios.length > 0 &&
          (confirmarVaciar ? (
            <span className="inline-flex items-center gap-2 text-sm text-[#c4bbd8]">
              ¿Borrar los {episodios.length} episodios?
              <button type="button" onClick={() => { onChange([]); setConfirmarVaciar(false); }} className="h-9 px-3 rounded-lg bg-red-500/15 text-red-300 font-semibold hover:bg-red-500/25">Sí, borrar</button>
              <button type="button" onClick={() => setConfirmarVaciar(false)} className="h-9 px-3 rounded-lg text-[#8b82a8] hover:text-[#f0eefa]">Cancelar</button>
            </span>
          ) : (
            <button type="button" className={`${botonSecundario} hover:!border-red-500/50 hover:!text-red-300`} onClick={() => setConfirmarVaciar(true)}>
              <Trash2 className="w-4 h-4" /> Vaciar lista
            </button>
          ))}
      </div>
      {episodios.length === 0 && (
        <p className="text-xs text-[#6f6886] flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5" /> Si no hay lista de episodios, el detalle simplemente no muestra esa sección.
        </p>
      )}
    </div>
  );
}

// ─── Enlaces (plataformas y sitios) ──────────────────────────────────────────

export function EditorEnlaces({
  enlaces, onChange, sugerencias, prefijoError, errores, textoAgregar,
}: {
  enlaces: EnlaceForm[];
  onChange: (e: EnlaceForm[]) => void;
  sugerencias: string[];
  prefijoError: "streaming" | "externales";
  errores: Errores;
  textoAgregar: string;
}) {
  const [nuevo, setNuevo] = useState<string | null>(null);
  const cambiar = (i: number, cambios: Partial<EnlaceForm>) =>
    onChange(enlaces.map((e, j) => (j === i ? { ...e, ...cambios } : e)));
  const agregar = (nombre = "") => {
    const clave = nuevaClave();
    setNuevo(clave);
    onChange([...enlaces, { clave, nombre, url: "" }]);
  };
  const usados = new Set(enlaces.map(e => e.nombre.toLowerCase()));
  const lleno = enlaces.length >= 20;

  return (
    <div className="space-y-2.5">
      {enlaces.map((e, i) => {
        const errUrl = errores[`${prefijoError}.${i}.url`];
        const errNombre = errores[`${prefijoError}.${i}.nombre`];
        return (
          <div key={e.clave} className="grid gap-2 sm:grid-cols-[1fr_12rem_2.5rem] items-start rounded-2xl sm:rounded-none border sm:border-0 border-[#2a2140] p-3 sm:p-0">
            <div>
              <input
                autoFocus={nuevo === e.clave}
                value={e.url}
                onChange={ev => cambiar(i, { url: ev.target.value })}
                onBlur={() => {
                  const url = normalizarUrl(e.url);
                  cambiar(i, { url, nombre: e.nombre || nombreDeSitio(url) });
                }}
                placeholder="Pega el enlace: https://…"
                aria-label={`Enlace ${i + 1}`}
                className={claseEntrada(Boolean(errUrl))}
              />
              {errUrl && <p className="text-red-400 text-xs mt-1">{errUrl}</p>}
            </div>
            <div>
              <input
                value={e.nombre}
                maxLength={60}
                onChange={ev => cambiar(i, { nombre: ev.target.value })}
                placeholder="Nombre (se completa solo)"
                aria-label={`Nombre del enlace ${i + 1}`}
                className={claseEntrada(Boolean(errNombre))}
              />
              {errNombre && <p className="text-red-400 text-xs mt-1">{errNombre}</p>}
            </div>
            <button type="button" className={`${botonMini} !w-10 !h-11 hover:!text-red-400 justify-self-end`} onClick={() => onChange(enlaces.filter((_, j) => j !== i))} aria-label={`Quitar ${e.nombre || "enlace"}`}>
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      })}
      {!lleno && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button type="button" onClick={() => agregar()} className={`${botonSecundario} !h-9`}>
            <Plus className="w-4 h-4" /> {textoAgregar}
          </button>
          {sugerencias.filter(s => !usados.has(s.toLowerCase())).map(s => (
            <button
              key={s}
              type="button"
              onClick={() => agregar(s)}
              className="h-9 px-3 rounded-xl border border-[#2a2140] text-xs text-[#8b82a8] hover:text-[#f0eefa] hover:border-[#946ed9]/50 inline-flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" /> {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
