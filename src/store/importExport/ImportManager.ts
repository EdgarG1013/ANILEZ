// Importa un archivo exportado y sincroniza cada entrada, grupo, lista e item con el backend,
// respetando un intervalo entre peticiones para no saturar la API.

import type { Entrada, Grupo, ListaPersonalizada, ItemListaGrupo, Estado } from "../biblioteca";
import { agregarALista, type CrearListaPayload } from "../../api/listaService";
import {
  crearGrupo as crearGrupoApi,
  crearListaGrupo,
  agregarItemGrupo,
} from "../../api/grupoService";
import { DELAY_ENTRE_ITEMS, buscarPorTitulo, esperar, fetchCatalogo } from "./catalogo";
import type { ArchivoExport, ImportEstado, ImportResultado } from "./tipos";

// ─── ImportManager: cola de importación con progreso y sincronización ───────

export class ImportManager {
  estado: ImportEstado = "idle";
  total = 0;
  procesados = 0;
  errores: { item: string; error: string }[] = [];
  mensajes: { texto: string; tipo: "info" | "exito" | "error" }[] = [];

  onProgress: ((procesados: number, total: number) => void) | null = null;
  onMensaje: ((msg: string, tipo: "info" | "exito" | "error") => void) | null = null;
  onEstadoChange: ((estado: ImportEstado) => void) | null = null;
  onCompletado: ((resultado: ImportResultado) => void) | null = null;

  private cancelado = false;

  private emitir(msg: string, tipo: "info" | "exito" | "error") {
    this.mensajes.push({ texto: msg, tipo });
    this.onMensaje?.(msg, tipo);
  }

  private actualizarEstado(estado: ImportEstado) {
    this.estado = estado;
    this.onEstadoChange?.(estado);
  }

  cancelar() {
    this.cancelado = true;
  }

  async iniciar(
    datos: ArchivoExport,
    reemplazarTodo: (d: { entradas?: Entrada[]; grupos?: Grupo[] }) => void,
  ): Promise<void> {
    this.cancelado = false;
    this.errores = [];
    this.mensajes = [];
    this.procesados = 0;

    const totalItemsGrupos = datos.grupos.reduce(
      (acc, g) => acc + g.listas.reduce((a, l) => a + l.items.length, 0),
      0,
    );
    this.total = datos.entradas.length + totalItemsGrupos;
    this.actualizarEstado("procesando");

    this.emitir(
      `Iniciando importación de ${datos.entradas.length} títulos y ${datos.grupos.length} grupos...`,
      "info",
    );

    // ── Procesar entradas ──
    const entradasImportadas: Entrada[] = [];
    let entradasConErrores = 0;

    for (const entrada of datos.entradas) {
      if (this.cancelado) break;

      try {
        let datosCat: Record<string, unknown> | null = null;

        if (entrada.id > 0) {
          // JSON import: buscar datos actuales del catálogo por ID
          datosCat = await fetchCatalogo(entrada.medio, entrada.id);
        } else {
          // TXT import: buscar por título
          this.emitir(`Buscando "${entrada.titulo}" en el catálogo...`, "info");
          datosCat = await buscarPorTitulo(entrada.medio, entrada.titulo);
          if (datosCat) {
            this.emitir(`Encontrado: "${datosCat.title as string}"`, "exito");
          }
        }

        const idReal = datosCat
          ? ((datosCat.id as number) || entrada.id)
          : entrada.id;

        // Si es TXT y no encontramos el título, saltar
        if (entrada.id === 0 && !datosCat) {
          entradasConErrores++;
          this.errores.push({ item: entrada.titulo, error: "No se encontró en el catálogo" });
          this.emitir(`"${entrada.titulo}" — no encontrado en el catálogo, omitido`, "error");
          this.procesados++;
          this.onProgress?.(this.procesados, this.total);
          await esperar(DELAY_ENTRE_ITEMS);
          continue;
        }

        // Construir entrada local
        const nuevaEntrada: Entrada = {
          listaId: null,
          id: idReal,
          medio: entrada.medio,
          titulo: (datosCat?.title as string) || entrada.titulo,
          img: (datosCat?.img as string) || entrada.img,
          tipo: (datosCat?.type as string) || entrada.tipo,
          estado: entrada.estado as Estado,
          progreso: entrada.progreso,
          total: (datosCat?.total as number) ?? entrada.total,
          favorito: entrada.favorito,
          puntuacion: entrada.puntuacion,
          notas: entrada.notas,
          fechaInicio: entrada.fechaInicio,
          fechaFin: entrada.fechaFin,
          agregado: entrada.agregado,
          orden: entrada.orden,
          etiquetas: entrada.etiquetas.length > 0
            ? entrada.etiquetas
            : ((datosCat?.genres as string[]) || []),
          urlRespaldo: null,
        };

        entradasImportadas.push(nuevaEntrada);

        // ── Sincronizar con backend ──
        try {
          const payload: CrearListaPayload = {
            tenraiId: String(idReal),
            medio: entrada.medio,
            estado: entrada.estado,
            progreso: entrada.progreso,
            favorito: entrada.favorito,
            puntuacion: entrada.puntuacion,
            notas: entrada.notas || undefined,
            etiquetas: nuevaEntrada.etiquetas,
            orden: entrada.orden,
            datosCatalogo: (datosCat || entrada) as unknown as Record<string, unknown>,
          };
          const resultado = await agregarALista(payload);
          // Actualizar listaId con el ID del backend
          nuevaEntrada.listaId = resultado.id;
          nuevaEntrada.urlRespaldo = resultado.urlRespaldo ?? null;
          this.emitir(`"${nuevaEntrada.titulo}" sincronizado con el servidor`, "exito");
        } catch (err) {
          this.emitir(
            `"${nuevaEntrada.titulo}" guardado localmente (error al sincronizar: ${err instanceof Error ? err.message : "desconocido"})`,
            "error",
          );
        }
      } catch (err) {
        entradasConErrores++;
        const msg = `Error al procesar "${entrada.titulo}": ${err instanceof Error ? err.message : "Error desconocido"}`;
        this.errores.push({ item: entrada.titulo, error: msg });
        this.emitir(msg, "error");
      }

      this.procesados++;
      this.onProgress?.(this.procesados, this.total);
      await esperar(DELAY_ENTRE_ITEMS);
    }

    // ── Procesar grupos ──
    const gruposImportados: Grupo[] = [];

    for (const grupo of datos.grupos) {
      if (this.cancelado) break;

      try {
        // ── Crear grupo en backend ──
        let grupoBackendId: string = crypto.randomUUID();
        try {
          const grupoCreado = await crearGrupoApi({
            titulo: grupo.titulo,
            descripcion: grupo.descripcion,
            etiquetas: grupo.etiquetas,
          });
          grupoBackendId = grupoCreado.id;
          this.emitir(`Grupo "${grupo.titulo}" creado en el servidor`, "exito");
        } catch {
          this.emitir(
            `Grupo "${grupo.titulo}" guardado localmente (error al sincronizar)`,
            "error",
          );
        }

        const listas: ListaPersonalizada[] = [];

        for (const lista of grupo.listas) {
          if (this.cancelado) break;

          // ── Crear lista en backend ──
          let listaBackendId: string = crypto.randomUUID();
          try {
            const listaCreada = await crearListaGrupo(grupoBackendId, {
              nombre: lista.nombre,
              orden: lista.orden,
            });
            listaBackendId = listaCreada.id;
          } catch {
            // silenciar
          }

          const items: ItemListaGrupo[] = [];

          for (const item of lista.items) {
            if (this.cancelado) break;

            let img = item.img;
            let tipo = item.tipo;
            const datosCatalogo = item.datosCatalogo ?? {};

            // Si no hay datos del catálogo en el archivo, buscar actuales
            if (Object.keys(datosCatalogo).length === 0) {
              const idNum = Number(item.tenraiId);
              if (!isNaN(idNum) && idNum > 0) {
                const datosCat = await fetchCatalogo(item.medio, idNum);
                if (datosCat) {
                  img = (datosCat.img as string) || img;
                  tipo = (datosCat.type as string) || tipo;
                }
                await esperar(DELAY_ENTRE_ITEMS);
              }
            } else {
              // Usar imágenes del datosCatalogo exportado
              const images = (datosCatalogo as Record<string, unknown>).images as Record<string, unknown> | undefined;
              const jpg = images?.jpg as Record<string, unknown> | undefined;
              img = (jpg?.large_image_url as string) || (jpg?.image_url as string) || (datosCatalogo as Record<string, unknown>).img as string || img;
              tipo = (datosCatalogo as Record<string, unknown>).type as string || tipo;
            }

            items.push({
              clave: `${item.medio}:${item.tenraiId}`,
              medio: item.medio,
              tenraiId: item.tenraiId,
              titulo: item.titulo,
              img,
              tipo,
              datosCatalogo,
              esExterno: item.esExterno,
            });

            // ── Agregar item al backend ──
            try {
              await agregarItemGrupo(listaBackendId, {
                medio: item.medio,
                tenraiId: item.tenraiId,
                orden: items.length - 1,
                datosCatalogo: Object.keys(datosCatalogo).length > 0 ? datosCatalogo : undefined,
              });
            } catch {
              // silenciar
            }

            this.procesados++;
            this.onProgress?.(this.procesados, this.total);
          }

          listas.push({
            id: listaBackendId,
            nombre: lista.nombre,
            items,
            orden: lista.orden,
          });
        }

        gruposImportados.push({
          id: grupoBackendId,
          titulo: grupo.titulo,
          descripcion: grupo.descripcion,
          portadaUrl: grupo.portadaUrl,
          etiquetas: [...grupo.etiquetas],
          listas,
          creadoEn: grupo.creadoEn || new Date().toISOString(),
        });

        this.emitir(
          `Grupo "${grupo.titulo}" importado con ${listas.length} listas.`,
          "exito",
        );
      } catch (err) {
        const msg = `Error al importar grupo "${grupo.titulo}": ${err instanceof Error ? err.message : "Error desconocido"}`;
        this.errores.push({ item: grupo.titulo, error: msg });
        this.emitir(msg, "error");
      }
    }

    // ── Guardar en estado local ──
    if (!this.cancelado) {
      reemplazarTodo({
        entradas: entradasImportadas.length > 0 ? entradasImportadas : undefined,
        grupos: gruposImportados.length > 0 ? gruposImportados : undefined,
      });
    }

    const resultado: ImportResultado = {
      entradasImportadas: entradasImportadas.length,
      entradasConErrores,
      gruposImportados: gruposImportados.length,
      errores: [...this.errores],
    };

    if (this.cancelado) {
      this.emitir("Importación cancelada por el usuario.", "error");
      this.actualizarEstado("cancelado");
    } else if (this.errores.length === 0) {
      this.emitir(
        `Importación completada: ${resultado.entradasImportadas} títulos, ${resultado.gruposImportados} grupos.`,
        "exito",
      );
      this.actualizarEstado("completado");
    } else {
      this.emitir(
        `Importación completada con ${this.errores.length} errores.`,
        "error",
      );
      this.actualizarEstado("completado");
    }

    this.onCompletado?.(resultado);
  }
}
