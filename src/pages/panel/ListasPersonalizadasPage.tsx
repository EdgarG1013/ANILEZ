import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ListPlus, Pencil, Plus, Trash2 } from "lucide-react";
import type { CatalogoItem, Medio } from "../../api/catalogoService";
import { extraerMensajeError } from "../../api/errores";
import { useBiblioteca, type Entrada, type ListaPersonal } from "../../store/biblioteca";
import FilaEntrada from "../../components/panel/FilaEntrada";
import ListaPersonalModal from "../../components/panel/ListaPersonalModal";
import AgregarTitulosModal from "../../components/panel/AgregarTitulosModal";
import DeleteConfirmModal from "../../components/compartido/DeleteConfirmModal";
import Select from "../../components/ui/Select";

// ─── Listas personalizadas ───────────────────────────────────────────────────
// Listas con nombre propio, fuera de "Listas de anime/manga" y de los grupos. Mismo diseño
// que las listas normales: las pestañas son las listas del usuario y cada fila es un título
// de la biblioteca (estado, progreso y favorito se comparten con las listas normales).
// Agregar un título del catálogo que no está en la biblioteca lo guarda primero en ella.

type Orden = "manual" | "fecha-desc" | "fecha-asc" | "alfa-asc" | "alfa-desc";
type FiltroMedio = "todos" | Medio;

const ORDENES: { valor: Orden; etiqueta: string }[] = [
  { valor: "manual", etiqueta: "Orden de la lista" },
  { valor: "fecha-desc", etiqueta: "Agregado a la lista (reciente)" },
  { valor: "fecha-asc", etiqueta: "Agregado a la lista (antiguo)" },
  { valor: "alfa-asc", etiqueta: "Alfabético (A-Z)" },
  { valor: "alfa-desc", etiqueta: "Alfabético (Z-A)" },
];

const FILTROS: { valor: FiltroMedio; etiqueta: string }[] = [
  { valor: "todos", etiqueta: "Todo" },
  { valor: "anime", etiqueta: "Anime" },
  { valor: "manga", etiqueta: "Manga" },
];

interface Fila {
  entrada: Entrada;
  orden: number;
  agregadoEn: string;
}

const estiloPestana = (activa: boolean) =>
  `h-10 px-4 rounded-xl text-sm font-semibold border transition-colors ${
    activa
      ? "bg-[#946ed9] border-[#946ed9] text-white"
      : "bg-[#16141e] border-[#2a2140] text-[#8b82a8] hover:text-[#f0eefa]"
  }`;

const botonIcono =
  "w-10 h-10 rounded-xl border border-[#2a2140] flex items-center justify-center text-[#8b82a8] transition-colors focus-visible:outline-2 focus-visible:outline-[#946ed9]";

export default function ListasPersonalizadasPage() {
  const {
    entradas, listasPersonales, clave, agregar,
    crearListaPersonal, actualizarListaPersonal, eliminarListaPersonal,
    agregarAListaPersonal, quitarDeListaPersonal, reordenarListaPersonal,
  } = useBiblioteca();

  // La lista activa vive en la URL (?lista=id): se puede compartir el enlace o volver con "atrás"
  const [params, setParams] = useSearchParams();
  const activa: ListaPersonal | undefined =
    listasPersonales.find(l => l.id === params.get("lista")) ?? listasPersonales[0];
  const seleccionar = (id: string) => setParams({ lista: id }, { replace: true });

  const [filtro, setFiltro] = useState<FiltroMedio>("todos");
  const [orden, setOrden] = useState<Orden>("manual");
  const [arrastrado, setArrastrado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const [modalLista, setModalLista] = useState<"crear" | "editar" | null>(null);
  const [agregando, setAgregando] = useState(false);
  const [listaAEliminar, setListaAEliminar] = useState<ListaPersonal | null>(null);
  const [filaAQuitar, setFilaAQuitar] = useState<Entrada | null>(null);

  // Memorizado: el modal reinicia sus campos cuando cambia este valor
  const datosEdicion = useMemo(
    () => (modalLista === "editar" && activa ? { nombre: activa.nombre, descripcion: activa.descripcion } : undefined),
    [modalLista, activa],
  );

  const porListaId = useMemo(
    () => new Map(entradas.filter(e => e.listaId).map(e => [e.listaId as string, e])),
    [entradas],
  );

  // Filas de la lista activa (los items cuyo título ya no está en la biblioteca no se muestran)
  const filas = useMemo<Fila[]>(() => {
    if (!activa) return [];
    return activa.items.flatMap(i => {
      const entrada = porListaId.get(i.entradaId);
      return entrada ? [{ entrada, orden: i.orden, agregadoEn: i.agregadoEn }] : [];
    });
  }, [activa, porListaId]);

  const visibles = useMemo(() => {
    const base = filas.filter(f => filtro === "todos" || f.entrada.medio === filtro);
    const copia = [...base];
    switch (orden) {
      case "alfa-asc": return copia.sort((a, b) => a.entrada.titulo.localeCompare(b.entrada.titulo, "es"));
      case "alfa-desc": return copia.sort((a, b) => b.entrada.titulo.localeCompare(a.entrada.titulo, "es"));
      case "fecha-asc": return copia.sort((a, b) => a.agregadoEn.localeCompare(b.agregadoEn));
      case "fecha-desc": return copia.sort((a, b) => b.agregadoEn.localeCompare(a.agregadoEn));
      default: return copia.sort((a, b) => a.orden - b.orden);
    }
  }, [filas, filtro, orden]);

  // Igual que en las listas normales: el orden manual se edita viendo la lista completa
  const manualActivo = orden === "manual" && filtro === "todos";

  const conteo = (l: ListaPersonal) => l.items.filter(i => porListaId.has(i.entradaId)).length;
  const clavesActivas = useMemo(
    () => new Set(filas.map(f => clave(f.entrada.medio, f.entrada.id))),
    [filas, clave],
  );

  function guardarOrden(ids: string[]) {
    if (activa) reordenarListaPersonal(activa.id, ids);
  }

  function moverA(fila: Fila, posicion: number) {
    const ids = visibles.map(f => f.entrada.listaId as string);
    const desde = ids.indexOf(fila.entrada.listaId as string);
    const hasta = Math.min(Math.max(posicion - 1, 0), ids.length - 1);
    if (desde === -1 || desde === hasta) return;
    ids.splice(hasta, 0, ids.splice(desde, 1)[0]);
    guardarOrden(ids);
  }

  /** Desde el modal: título de la biblioteca o del catálogo (en ese caso se guarda primero en la biblioteca) */
  async function agregarTitulo(medio: Medio, tenraiId: string, datosCatalogo?: Record<string, unknown>) {
    if (!activa) return;
    setAviso(null);
    let entrada = entradas.find(e => e.medio === medio && String(e.id) === tenraiId) ?? null;
    if (!entrada && datosCatalogo) {
      entrada = await agregar(datosCatalogo as unknown as CatalogoItem, medio);
    }
    if (!entrada?.listaId) {
      setAviso("No se pudo guardar el título en tu biblioteca. Inténtalo de nuevo.");
      return;
    }
    try {
      await agregarAListaPersonal(activa.id, entrada.listaId);
    } catch (err) {
      setAviso(extraerMensajeError(err, "No se pudo agregar el título a la lista."));
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-wider mb-5" style={{ fontFamily: "'Oxanium', sans-serif" }}>
        Listas personalizadas
      </h1>

      {listasPersonales.length === 0 ? (
        <section className="bg-[#110f1a] border border-[#2a2140] rounded-2xl px-6 py-14 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#946ed9]/15 flex items-center justify-center mx-auto mb-4">
            <ListPlus className="w-6 h-6 text-[#946ed9]" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: "'Oxanium', sans-serif" }}>
            Crea tu primera lista
          </h2>
          <p className="text-sm text-[#8b82a8] max-w-md mx-auto mb-6 leading-relaxed">
            Arma listas a tu manera, como "Para ver en vacaciones" o "Mangas de fantasía", mezclando anime y manga.
            Los títulos conservan su estado y progreso de tu biblioteca.
          </p>
          <button
            onClick={() => setModalLista("crear")}
            className="h-11 px-5 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity"
            style={{ background: "linear-gradient(135deg, #946ed9, #7c4dca)" }}
          >
            <Plus className="w-4 h-4" /> Nueva lista
          </button>
        </section>
      ) : (
        <>
          {/* Pestañas: una por lista + crear */}
          <div className="flex flex-wrap gap-2 mb-4" role="tablist" aria-label="Tus listas personalizadas">
            {listasPersonales.map(l => (
              <button
                key={l.id}
                role="tab"
                aria-selected={activa?.id === l.id}
                onClick={() => seleccionar(l.id)}
                className={`${estiloPestana(activa?.id === l.id)} max-w-full truncate`}
                style={{ fontFamily: "'Oxanium', sans-serif" }}
              >
                {l.nombre} <span className="opacity-70">({conteo(l)})</span>
              </button>
            ))}
            <button
              onClick={() => setModalLista("crear")}
              className="h-10 px-4 rounded-xl text-sm font-semibold border border-dashed border-[#3a3058] text-[#b08ee8] hover:border-[#946ed9] hover:text-[#f0eefa] transition-colors inline-flex items-center gap-1.5"
              style={{ fontFamily: "'Oxanium', sans-serif" }}
            >
              <Plus className="w-4 h-4" /> Nueva lista
            </button>
          </div>

          {activa && (
            <>
              {/* Encabezado de la lista activa */}
              <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4 mb-5">
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-semibold break-words" style={{ fontFamily: "'Oxanium', sans-serif" }}>
                    {activa.nombre}
                  </h2>
                  {activa.descripcion && (
                    <p className="text-sm text-[#8b82a8] mt-1 max-w-2xl break-words">{activa.descripcion}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setAgregando(true)}
                    className="h-10 px-4 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                    style={{ background: "linear-gradient(135deg, #946ed9, #7c4dca)" }}
                  >
                    <Plus className="w-4 h-4" /> Agregar títulos
                  </button>
                  <button
                    onClick={() => setModalLista("editar")}
                    aria-label={`Editar la lista ${activa.nombre}`}
                    className={`${botonIcono} hover:text-[#f0eefa] hover:border-[#946ed9]/60`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setListaAEliminar(activa)}
                    aria-label={`Eliminar la lista ${activa.nombre}`}
                    className={`${botonIcono} hover:text-[#ff9aa8] hover:border-[#ff9aa8]/50`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {aviso && (
                <p role="alert" className="mb-4 text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-2.5">
                  {aviso}
                </p>
              )}

              {/* Filtro por medio y ordenamiento */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3 mb-5">
                <div className="flex gap-1 p-1 rounded-xl bg-[#16141e] border border-[#2a2140]" role="group" aria-label="Mostrar">
                  {FILTROS.map(f => (
                    <button
                      key={f.valor}
                      onClick={() => setFiltro(f.valor)}
                      aria-pressed={filtro === f.valor}
                      className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors ${
                        filtro === f.valor ? "bg-[#2a2140] text-[#f0eefa]" : "text-[#8b82a8] hover:text-[#f0eefa]"
                      }`}
                    >
                      {f.etiqueta}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[#8b82a8]">Ordenar por</label>
                  <Select valor={orden} onChange={v => setOrden(v as Orden)} opciones={ORDENES} className="w-60" />
                </div>
                {/* En móvil no hay arrastre ni campo de posición (como en las listas normales) */}
                {manualActivo && visibles.length > 1 && (
                  <span className="hidden sm:inline text-xs text-[#8b82a8]">
                    Arrastra las filas o escribe el número de posición para reordenar.
                  </span>
                )}
              </div>

              {visibles.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-[#8b82a8] mb-4">
                    {filas.length === 0
                      ? "Esta lista está vacía."
                      : `No hay ${filtro === "anime" ? "anime" : "manga"} en esta lista.`}
                  </p>
                  {filas.length === 0 && (
                    <button
                      onClick={() => setAgregando(true)}
                      className="h-10 px-4 rounded-xl text-sm font-semibold border border-[#2a2140] text-[#f0eefa] hover:border-[#946ed9]/60 inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" /> Agregar títulos
                    </button>
                  )}
                </div>
              ) : (
                <ul className="bg-[#110f1a] border border-[#2a2140] rounded-2xl divide-y divide-[#2a2140]">
                  {visibles.map((f, i) => {
                    const id = f.entrada.listaId as string;
                    return (
                      <FilaEntrada
                        key={id}
                        entrada={f.entrada}
                        posicion={i + 1}
                        total={visibles.length}
                        manual={manualActivo}
                        onMoverA={pos => moverA(f, pos)}
                        onArrastrarInicio={() => setArrastrado(id)}
                        onSoltar={() => {
                          if (!arrastrado) return;
                          const ids = visibles.map(x => x.entrada.listaId as string);
                          const desde = ids.indexOf(arrastrado);
                          if (desde === -1) return;
                          ids.splice(i, 0, ids.splice(desde, 1)[0]);
                          guardarOrden(ids);
                          setArrastrado(null);
                        }}
                        onQuitar={() => setFilaAQuitar(f.entrada)}
                        etiquetaQuitar={`Quitar ${f.entrada.titulo} de ${activa.nombre}`}
                      />
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </>
      )}

      {/* ── Modales ── */}
      <ListaPersonalModal
        isOpen={modalLista !== null}
        onClose={() => setModalLista(null)}
        inicial={datosEdicion}
        onGuardar={async datos => {
          if (modalLista === "editar" && activa) {
            await actualizarListaPersonal(activa.id, datos);
          } else {
            const nueva = await crearListaPersonal(datos.nombre, datos.descripcion);
            seleccionar(nueva.id);
          }
        }}
      />

      {activa && (
        <AgregarTitulosModal
          isOpen={agregando}
          onClose={() => setAgregando(false)}
          listaNombre={activa.nombre}
          entradas={entradas}
          clavesActivas={clavesActivas}
          clave={clave}
          onAgregarItem={(medio, tenraiId, datos) => { void agregarTitulo(medio, tenraiId, datos); }}
        />
      )}

      <DeleteConfirmModal
        isOpen={listaAEliminar !== null}
        onClose={() => setListaAEliminar(null)}
        onConfirm={async () => {
          if (!listaAEliminar) return;
          const id = listaAEliminar.id;
          setListaAEliminar(null);
          try {
            await eliminarListaPersonal(id);
            setParams({}, { replace: true });
          } catch (err) {
            setAviso(extraerMensajeError(err, "No se pudo eliminar la lista."));
          }
        }}
        title={listaAEliminar?.nombre ?? ""}
        itemLabel="la lista"
        mensaje={
          <>
            Se eliminará la lista <span className="text-[#f0eefa] font-medium">"{listaAEliminar?.nombre}"</span>.
            Los títulos seguirán en tu biblioteca.
          </>
        }
      />

      <DeleteConfirmModal
        isOpen={filaAQuitar !== null}
        onClose={() => setFilaAQuitar(null)}
        onConfirm={() => {
          if (activa && filaAQuitar?.listaId) void quitarDeListaPersonal(activa.id, filaAQuitar.listaId);
          setFilaAQuitar(null);
        }}
        title={filaAQuitar?.titulo ?? ""}
        titulo="¿Quitar de la lista?"
        textoConfirmar="Quitar"
        mensaje={
          <>
            Se quitará <span className="text-[#f0eefa] font-medium">"{filaAQuitar?.titulo}"</span> de{" "}
            <span className="text-[#f0eefa] font-medium">"{activa?.nombre}"</span>. Seguirá en tu biblioteca.
          </>
        }
      />
    </div>
  );
}
