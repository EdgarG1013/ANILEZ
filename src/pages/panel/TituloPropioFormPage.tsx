import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useBlocker, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, Check, History, Loader2, Save } from "lucide-react";
import type { Medio } from "../../api/catalogoService";
import type { TituloPropio } from "../../api/titulosPropiosService";
import { useGuardarTituloPropio, useTituloPropio } from "../../api/consultasTitulosPropios";
import { extraerMensajeError } from "../../api/errores";
import DeleteConfirmModal from "../../components/compartido/DeleteConfirmModal";
import VistaPrevia, { MedidorCompletitud } from "../../components/titulos-propios/VistaPrevia";
import {
  PasoBasico, PasoContenido, PasoEnlaces, PasoFicha, PasoImagenes, PasoSeguimiento, type PasoProps,
} from "../../components/titulos-propios/PasosFormulario";
import {
  aPayload, completitud, deTituloPropio, formularioVacio, pasoDeCampo, pasosPara, validar,
  type Formulario, type IdPaso,
} from "../../components/titulos-propios/formulario";

// ─── Crear o editar un título propio ─────────────────────────────────────────
// Asistente en 6 pasos. Solo el título es obligatorio: se puede guardar en cualquier paso.
// Al crear, se guarda un borrador en este navegador mientras se escribe; al editar, se avisa
// antes de salir con cambios sin guardar.

const CLAVE_BORRADOR = "anilez:borrador-titulo-propio";

interface Borrador { f: Formulario; paso: number }

function leerBorrador(): Borrador | null {
  try {
    const crudo = localStorage.getItem(CLAVE_BORRADOR);
    if (!crudo) return null;
    const b = JSON.parse(crudo) as Borrador;
    // Se completa con los campos vacíos por si el borrador es de una versión anterior del formulario
    return b?.f ? { f: { ...formularioVacio(b.f.medio), ...b.f }, paso: Number(b.paso) || 0 } : null;
  } catch {
    return null;
  }
}
function guardarBorrador(b: Borrador) {
  try { localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(b)); } catch { /* sin almacenamiento: no pasa nada */ }
}
function borrarBorrador() {
  try { localStorage.removeItem(CLAVE_BORRADOR); } catch { /* idem */ }
}

const PASOS: Record<IdPaso, (p: PasoProps) => ReactNode> = {
  basico: PasoBasico,
  imagenes: PasoImagenes,
  ficha: PasoFicha,
  contenido: PasoContenido,
  enlaces: PasoEnlaces,
  seguimiento: PasoSeguimiento,
};

export default function TituloPropioFormPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const consulta = useTituloPropio(id);

  if (!id) {
    const medio: Medio = params.get("medio") === "manga" ? "manga" : "anime";
    return <Asistente key="nuevo" medioInicial={medio} />;
  }
  if (consulta.isPending) {
    return (
      <div className="flex items-center justify-center py-24 text-[#8b82a8]">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }
  if (consulta.isError || !consulta.data) {
    return (
      <div className="max-w-xl mx-auto text-center py-16">
        <p className="text-[#f0eefa] mb-2">No encontramos ese título.</p>
        <Link to="/panel/mis-titulos" className="text-sm text-[#b08ee8] hover:text-[#f0eefa]">Volver a mis títulos</Link>
      </div>
    );
  }
  return <Asistente key={id} existente={consulta.data} />;
}

function Asistente({ existente, medioInicial = "anime" }: { existente?: TituloPropio; medioInicial?: Medio }) {
  const navigate = useNavigate();
  const guardar = useGuardarTituloPropio();
  const editando = Boolean(existente);

  // Estado inicial: el título a editar, el borrador pendiente o un formulario vacío
  const [inicio] = useState(() => {
    if (existente) return { f: deTituloPropio(existente), paso: 0, deBorrador: false };
    const b = leerBorrador();
    return b ? { ...b, deBorrador: true } : { f: formularioVacio(medioInicial), paso: 0, deBorrador: false };
  });
  const [f, setF] = useState<Formulario>(inicio.f);
  const [indice, setIndice] = useState(Math.min(inicio.paso, 5));
  const [mostrarErrores, setMostrarErrores] = useState(false);
  const [modificado, setModificado] = useState(false);
  const [avisoBorrador, setAvisoBorrador] = useState(inicio.deBorrador);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  const tarjeta = useRef<HTMLDivElement>(null);
  const saliendo = useRef(false);
  // Ref además del estado: el bloqueo de navegación la lee al instante, sin esperar al siguiente render
  const sinGuardar = useRef(false);

  // Precarga el detalle: al guardar se navega allí y así no hay que esperar a que se descargue
  useEffect(() => { void import("./TituloPropioPage"); }, []);

  const pasos = pasosPara(f.medio);
  const paso = pasos[indice];
  const errores = useMemo(() => (mostrarErrores ? validar(f) : {}), [f, mostrarErrores]);
  const { porcentaje, pendientes } = completitud(f);
  const pasosConError = new Set(Object.keys(errores).map(pasoDeCampo));
  const ultimo = indice === pasos.length - 1;

  const set = (cambios: Partial<Formulario>) => {
    setF(prev => ({ ...prev, ...cambios }));
    setModificado(true);
    sinGuardar.current = true;
  };

  // Borrador automático (solo al crear)
  useEffect(() => {
    if (editando || !modificado) return;
    const t = setTimeout(() => guardarBorrador({ f, paso: indice }), 500);
    return () => clearTimeout(t);
  }, [f, indice, editando, modificado]);

  // Al editar: avisar antes de salir con cambios sin guardar (dentro de la app y al cerrar la pestaña)
  const bloqueo = useBlocker(
    ({ currentLocation, nextLocation }) =>
      editando && sinGuardar.current && !saliendo.current && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!editando || !modificado) return;
    const alSalir = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", alSalir);
    return () => window.removeEventListener("beforeunload", alSalir);
  }, [editando, modificado]);

  function irA(i: number) {
    setIndice(i);
    requestAnimationFrame(() => tarjeta.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  const irAPaso = (p: IdPaso) => irA(pasos.findIndex(x => x.id === p));

  function siguiente() {
    const errs = validar(f);
    const delPaso = Object.keys(errs).filter(c => pasoDeCampo(c) === paso.id);
    if (delPaso.length) {
      setMostrarErrores(true);
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[role=alert]")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    irA(indice + 1);
  }

  async function enviar() {
    if (guardar.isPending) return;
    const errs = validar(f);
    const campos = Object.keys(errs);
    if (campos.length) {
      setMostrarErrores(true);
      const primero = pasos.findIndex(p => p.id === pasoDeCampo(campos[0]));
      if (primero !== indice) irA(primero);
      setErrorGuardar("Revisa los campos marcados antes de guardar.");
      return;
    }
    setErrorGuardar(null);
    try {
      const titulo = await guardar.mutateAsync({ id: existente?.id, datos: aPayload(f) });
      saliendo.current = true;
      if (!editando) borrarBorrador();
      navigate(`/panel/mis-titulos/${titulo.id}`, { replace: true });
    } catch (err) {
      setErrorGuardar(extraerMensajeError(err, "No pudimos guardar el título. Inténtalo de nuevo."));
    }
  }

  function empezarDeCero() {
    borrarBorrador();
    setF(formularioVacio(medioInicial));
    setIndice(0);
    setModificado(false);
    sinGuardar.current = false;
    setMostrarErrores(false);
    setAvisoBorrador(false);
  }

  // Ctrl/Cmd + Enter guarda desde cualquier paso
  const enviarRef = useRef(enviar);
  useEffect(() => { enviarRef.current = enviar; });
  useEffect(() => {
    const alPresionar = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); void enviarRef.current(); }
    };
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, []);

  const Paso = PASOS[paso.id];
  const pendientesDelPaso = new Set(pendientes.map(p => p.paso));

  return (
    <div className="max-w-6xl mx-auto">
      <Link
        to={editando ? `/panel/mis-titulos/${existente!.id}` : "/panel/mis-titulos"}
        className="inline-flex items-center gap-2 text-sm text-[#8b82a8] hover:text-[#f0eefa] mb-4 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> {editando ? "Volver al título" : "Mis títulos"}
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-wide truncate" style={{ fontFamily: "'Oxanium', sans-serif" }}>
            {editando ? `Editar «${existente!.titulo}»` : "Nuevo título propio"}
          </h1>
          <p className="text-sm text-[#8b82a8] mt-1">
            {editando
              ? "Cambia lo que quieras y guarda."
              : "Para anime o manga que no están en el catálogo. Solo el título es obligatorio; lo demás puedes completarlo cuando quieras."}
          </p>
        </div>
        <div className="lg:hidden">
          <MedidorCompletitud porcentaje={porcentaje} compacto />
        </div>
      </div>

      {avisoBorrador && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[#946ed9]/40 bg-[#946ed9]/10 px-4 py-3 text-sm">
          <History className="w-4 h-4 text-[#b08ee8] shrink-0" />
          <span className="flex-1 min-w-[12rem] text-[#e6defa]">
            Seguimos con tu borrador{f.titulo.trim() ? ` de «${f.titulo.trim()}»` : ""}. Se guardó en este navegador.
          </span>
          <button type="button" onClick={() => setAvisoBorrador(false)} className="h-8 px-3 rounded-lg text-[#c4bbd8] hover:text-[#f0eefa]">Entendido</button>
          <button type="button" onClick={empezarDeCero} className="h-8 px-3 rounded-lg border border-[#946ed9]/50 text-[#f0eefa] hover:bg-[#946ed9]/20">Empezar de cero</button>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] items-start">
        <div className="min-w-0">
          {/* Pasos */}
          <nav aria-label="Pasos del formulario" className="mb-4 -mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto">
            <ol className="flex gap-1.5 min-w-max sm:min-w-0 sm:grid sm:grid-cols-6">
              {pasos.map((p, i) => {
                const actual = i === indice;
                const conError = pasosConError.has(p.id);
                // El seguimiento no tiene campos que medir: nunca se marca como listo por sí solo
                const listo = p.id !== "seguimiento" && !pendientesDelPaso.has(p.id) && !conError;
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => irA(i)}
                      aria-current={actual ? "step" : undefined}
                      className={`w-full h-full flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1 px-3 py-2 sm:py-2.5 rounded-xl border text-left transition-colors ${
                        actual
                          ? "border-[#946ed9] bg-[#946ed9]/12"
                          : "border-[#2a2140] bg-[#110f1a] hover:border-[#946ed9]/50"
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                          conError ? "bg-red-500/20 text-red-300" : actual ? "bg-[#946ed9] text-white" : listo ? "bg-[#946ed9]/20 text-[#b08ee8]" : "bg-[#16141e] text-[#8b82a8]"
                        }`}
                      >
                        {conError ? "!" : listo && !actual ? <Check className="w-3.5 h-3.5" /> : i + 1}
                      </span>
                      <span className={`text-xs font-semibold whitespace-nowrap sm:whitespace-normal sm:leading-tight ${actual ? "text-[#f0eefa]" : "text-[#8b82a8]"}`}>
                        {p.titulo}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Paso actual */}
          <div ref={tarjeta} className="scroll-mt-24 rounded-2xl border border-[#2a2140] bg-[#110f1a] p-4 sm:p-6">
            <div className="mb-6">
              <p className="text-[11px] uppercase tracking-wider text-[#946ed9] font-semibold">Paso {indice + 1} de {pasos.length}</p>
              <h2 className="text-xl font-semibold mt-1" style={{ fontFamily: "'Oxanium', sans-serif" }}>{paso.titulo}</h2>
              <p className="text-sm text-[#8b82a8] mt-0.5">{paso.descripcion}</p>
            </div>
            <Paso f={f} set={set} errores={errores} />
          </div>

          {errorGuardar && (
            <p role="alert" className="mt-4 flex items-start gap-2 text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {errorGuardar}
            </p>
          )}

          {/* Navegación */}
          <div className="sticky bottom-0 z-10 -mx-4 sm:mx-0 mt-4 px-4 sm:px-0 py-3 bg-[#0a0910]/95 backdrop-blur sm:bg-transparent sm:backdrop-blur-none flex items-center gap-2 border-t border-[#2a2140] sm:border-0">
            <button
              type="button"
              onClick={() => irA(indice - 1)}
              disabled={indice === 0}
              className="h-11 px-4 rounded-xl border border-[#2a2140] text-sm font-semibold text-[#c4bbd8] hover:border-[#946ed9]/60 disabled:opacity-30 inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" /> <span className="hidden sm:inline">Anterior</span>
            </button>
            <div className="flex-1" />
            {!ultimo && (
              <button
                type="button"
                onClick={enviar}
                disabled={guardar.isPending}
                className="h-11 px-4 rounded-xl border border-[#2a2140] text-sm font-semibold text-[#c4bbd8] hover:border-[#946ed9]/60 hover:text-[#f0eefa] disabled:opacity-50 inline-flex items-center gap-2"
                title="Ctrl + Enter"
              >
                {guardar.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Guardar<span className="hidden sm:inline"> ya</span></span>
              </button>
            )}
            <button
              type="button"
              onClick={ultimo ? enviar : siguiente}
              disabled={ultimo && guardar.isPending}
              className="h-11 px-5 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-60"
              style={{ background: "linear-gradient(135deg, #946ed9, #7c4dca)", fontFamily: "'Oxanium', sans-serif" }}
            >
              {ultimo ? (
                <>
                  {guardar.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {editando ? "Guardar cambios" : "Guardar título"}
                </>
              ) : (
                <>
                  Siguiente <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>

        <aside className="hidden lg:block sticky top-24">
          <VistaPrevia f={f} onIrAPaso={irAPaso} />
        </aside>
      </div>

      <DeleteConfirmModal
        isOpen={bloqueo.state === "blocked"}
        onClose={() => bloqueo.reset?.()}
        onConfirm={() => bloqueo.proceed?.()}
        title={f.titulo}
        titulo="¿Salir sin guardar?"
        mensaje="Tienes cambios sin guardar en este título. Si sales ahora, se pierden."
        textoConfirmar="Salir sin guardar"
      />
    </div>
  );
}
