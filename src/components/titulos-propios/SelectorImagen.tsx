import { useRef, useState, type ClipboardEvent, type DragEvent } from "react";
import { ImagePlus, Link2, Loader2, RefreshCw, Trash2, Upload } from "lucide-react";
import { subirImagenTituloPropio } from "../../api/titulosPropiosService";
import { extraerMensajeError } from "../../api/errores";
import { Campo } from "./campos";
import { claseEntrada } from "./estilos";
import { esUrlHttp, normalizarUrl } from "./formulario";

// ─── Imagen de la ficha: subir, soltar, pegar o enlazar ──────────────────────
// La imagen se sube en cuanto se elige (la API devuelve su URL) para mostrarla al instante;
// también se puede pegar con Ctrl+V sobre el recuadro o usar la dirección de una imagen.

const TAMANO_MAXIMO = 4 * 1024 * 1024;
const TIPOS = ["image/jpeg", "image/png", "image/webp", "image/gif"];

interface Props {
  etiqueta: string;
  valor: string;
  onChange: (url: string) => void;
  forma: "portada" | "banner" | "avatar";
  ayuda?: string;
  error?: string;
  opcional?: boolean;
}

const ASPECTO = { portada: "aspect-[2/3]", banner: "aspect-[16/6]", avatar: "aspect-square" };

export default function SelectorImagen({ etiqueta, valor, onChange, forma, ayuda, error, opcional }: Props) {
  const archivo = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [modoUrl, setModoUrl] = useState(false);
  const [url, setUrl] = useState("");
  const [fallo, setFallo] = useState<string | null>(null);
  const [rota, setRota] = useState(false);

  async function subir(f: File | undefined) {
    if (!f) return;
    if (!TIPOS.includes(f.type)) return setFallo("Usa una imagen JPG, PNG, WEBP o GIF.");
    if (f.size > TAMANO_MAXIMO) return setFallo("La imagen pesa más de 4 MB. Prueba con una más liviana.");
    setFallo(null);
    setSubiendo(true);
    try {
      onChange(await subirImagenTituloPropio(f));
      setRota(false);
    } catch (err) {
      setFallo(extraerMensajeError(err, "No pudimos subir la imagen. Inténtalo de nuevo."));
    } finally {
      setSubiendo(false);
    }
  }

  function usarUrl() {
    const limpia = normalizarUrl(url);
    if (!esUrlHttp(limpia)) return setFallo("Pega la dirección completa de la imagen (https://…).");
    setFallo(null);
    setRota(false);
    onChange(limpia);
    setUrl("");
    setModoUrl(false);
  }

  const alSoltar = (e: DragEvent) => {
    e.preventDefault();
    setArrastrando(false);
    void subir(e.dataTransfer.files[0]);
  };
  const alPegar = (e: ClipboardEvent) => {
    const imagen = [...e.clipboardData.files].find(f => f.type.startsWith("image/"));
    if (imagen) {
      e.preventDefault();
      void subir(imagen);
    }
  };

  const tamano = forma === "avatar" ? "w-24" : forma === "portada" ? "w-full max-w-[220px]" : "w-full";

  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda} error={fallo ?? error ?? (rota ? "No pudimos cargar esa imagen: revisa la dirección." : undefined)} opcional={opcional}>
      <div className={`${tamano} ${ASPECTO[forma]} relative`}>
        {valor ? (
          <div className="group absolute inset-0 rounded-2xl overflow-hidden border border-[#2a2140] bg-[#0d0b16]">
            <img
              src={valor}
              alt={`Vista previa: ${etiqueta.toLowerCase()}`}
              className="w-full h-full object-cover"
              onError={() => setRota(true)}
              onLoad={() => setRota(false)}
            />
            <div className="absolute inset-x-0 bottom-0 p-2 flex justify-end gap-1.5 bg-gradient-to-t from-black/70 to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => archivo.current?.click()}
                className="h-8 px-2.5 rounded-lg bg-black/60 text-white text-xs inline-flex items-center gap-1.5 hover:bg-black/80"
                aria-label={`Cambiar ${etiqueta.toLowerCase()}`}
              >
                <RefreshCw className="w-3.5 h-3.5" /> {forma !== "avatar" && "Cambiar"}
              </button>
              <button
                type="button"
                onClick={() => { onChange(""); setRota(false); }}
                className="h-8 w-8 rounded-lg bg-black/60 text-white inline-flex items-center justify-center hover:bg-red-500/80"
                aria-label={`Quitar ${etiqueta.toLowerCase()}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            {subiendo && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-white animate-spin" />
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => archivo.current?.click()}
            onDragOver={e => { e.preventDefault(); setArrastrando(true); }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={alSoltar}
            onPaste={alPegar}
            disabled={subiendo}
            className={`absolute inset-0 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 px-3 text-center transition-colors ${
              arrastrando ? "border-[#946ed9] bg-[#946ed9]/10" : "border-[#2a2140] bg-[#0d0b16] hover:border-[#946ed9]/60 hover:bg-[#16141e]"
            }`}
          >
            {subiendo ? (
              <>
                <Loader2 className="w-6 h-6 text-[#946ed9] animate-spin" />
                <span className="text-xs text-[#8b82a8]">Subiendo…</span>
              </>
            ) : (
              <>
                <span className="w-10 h-10 rounded-xl bg-[#946ed9]/15 text-[#946ed9] flex items-center justify-center">
                  {arrastrando ? <Upload className="w-5 h-5" /> : <ImagePlus className="w-5 h-5" />}
                </span>
                {forma !== "avatar" && (
                  <>
                    <span className="text-sm text-[#f0eefa]">{arrastrando ? "Suelta la imagen aquí" : "Elegir o arrastrar imagen"}</span>
                    <span className="text-[11px] text-[#6f6886]">También puedes pegarla con Ctrl+V · Máx. 4 MB</span>
                  </>
                )}
              </>
            )}
          </button>
        )}
      </div>

      <input
        ref={archivo}
        type="file"
        accept={TIPOS.join(",")}
        className="hidden"
        onChange={e => { void subir(e.target.files?.[0]); e.target.value = ""; }}
      />

      {modoUrl ? (
        <div className={`flex gap-2 ${forma === "portada" ? "max-w-[420px]" : ""}`}>
          <input
            autoFocus
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter") { e.preventDefault(); usarUrl(); }
              if (e.key === "Escape") setModoUrl(false);
            }}
            placeholder="https://…/imagen.jpg"
            aria-label={`Dirección de la imagen: ${etiqueta.toLowerCase()}`}
            className={claseEntrada()}
          />
          <button type="button" onClick={usarUrl} className="h-11 px-4 shrink-0 rounded-xl bg-[#946ed9] text-white text-sm font-semibold hover:bg-[#b08ee8]">
            Usar
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setModoUrl(true)}
          className="self-start text-xs text-[#b08ee8] hover:text-[#f0eefa] inline-flex items-center gap-1.5"
        >
          <Link2 className="w-3.5 h-3.5" /> Usar la dirección de una imagen
        </button>
      )}
    </Campo>
  );
}
