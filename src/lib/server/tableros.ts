import { error } from '@sveltejs/kit';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	puedeEscribir,
	type Analisis,
	type Columna,
	type Etiqueta,
	type Historial,
	type ItemChecklist,
	type Miembro,
	type Movimiento,
	type Persona,
	type Rol,
	type Tablero,
	type TareaAsignada,
	type Tarjeta
} from '#lib/tableros/tipos.ts';

// Todo se hace con la sesión de la persona: deciden las reglas y las funciones de la base.
// Las funciones kanban_* piden el id de usuario y lo comparan con auth.uid()

// Los mensajes de la base no se muestran: se traducen los que la persona puede resolver
function fallar(original: string): never {
	if (/único admin/i.test(original))
		error(409, 'El tablero tiene que tener al menos una persona como Admin.');
	if (/límite de \d+ etiquetas/i.test(original))
		error(409, 'El tablero ya tiene el máximo de etiquetas.');
	if (/no habilitado/i.test(original))
		error(409, 'Esa persona no está habilitada para usar tableros.');
	if (/no encontrad/i.test(original)) error(404, 'Eso ya no existe. Actualizá la pantalla.');
	if (/no autorizado|no es miembro|solo admin/i.test(original))
		error(403, 'No tenés permiso para hacer eso en este tablero.');
	console.error('tableros:', original);
	error(500, 'No se pudo completar la acción.');
}

async function llamar<T>(
	supabase: SupabaseClient,
	funcion: string,
	parametros?: Record<string, unknown>
): Promise<T> {
	const respuesta = await supabase.rpc(funcion, parametros);
	if (respuesta.error) fallar(respuesta.error.message);
	return respuesta.data as T;
}

function filas<T>(respuesta: { data: unknown; error: { message: string } | null }): T[] {
	if (respuesta.error) fallar(respuesta.error.message);
	return (respuesta.data ?? []) as T[];
}

// --- Lectura ---

// Solo los tableros activos donde la persona es miembro
export const listarTableros = (supabase: SupabaseClient, usuario: string) =>
	llamar<Tablero[]>(supabase, 'kanban_listar_proyectos', { p_usuario_id: usuario });

export async function buscarTablero(
	supabase: SupabaseClient,
	usuario: string,
	id: string
): Promise<Tablero> {
	const tablero = (await listarTableros(supabase, usuario)).find((t) => t.id === id);
	if (!tablero) error(404, 'El tablero no existe o no sos parte');
	return tablero;
}

async function personasHabilitadas(supabase: SupabaseClient): Promise<Persona[]> {
	const lista = await llamar<Persona[]>(supabase, 'kanban_listar_usuarios_habilitados');
	// La función trae además CUIL y mail: no van al navegador
	return lista.map(({ usuario_id, nombre }) => ({ usuario_id, nombre }));
}

interface FilaTablero {
	columna_id: string | null;
	columna_nombre: string | null;
	columna_color: string | null;
	columna_orden: number | null;
	columna_limite: number | null;
	tarjeta_id: string | null;
	tarjeta_titulo: string | null;
	tarjeta_descripcion: string | null;
	tarjeta_etiqueta: string | null;
	tarjeta_fecha_vencimiento: string | null;
	tarjeta_orden: number | null;
	tarjeta_estado: string | null;
	tarjeta_prioridad: Tarjeta['prioridad'] | null;
	asignados: string[] | null;
	checklist_total: number | null;
	checklist_completados: number | null;
	etiquetas_ids: string[] | null;
}

export async function leerTablero(supabase: SupabaseClient, usuario: string, id: string) {
	const tablero = await buscarTablero(supabase, usuario, id);
	const [planas, etiquetas, integrantes, personas] = await Promise.all([
		llamar<FilaTablero[]>(supabase, 'kanban_ver_proyecto', {
			p_proyecto_id: id,
			p_usuario_id: usuario
		}),
		supabase
			.from('kanban_etiquetas')
			.select('id, nombre, color')
			.eq('proyecto_id', id)
			.eq('activo', true)
			.order('creado_en')
			.then((r) => filas<Etiqueta>(r)),
		supabase
			.from('kanban_proyecto_miembros')
			.select('usuario_id, rol')
			.eq('proyecto_id', id)
			.eq('activo', true)
			.then((r) => filas<{ usuario_id: string; rol: Rol }>(r)),
		personasHabilitadas(supabase)
	]);

	// La función devuelve una fila por tarjeta, con su columna repetida
	const columnas = new Map<string, Columna>();
	const tarjetas = new Map<string, Tarjeta>();
	for (const f of planas) {
		if (!f.columna_id) continue;
		columnas.set(f.columna_id, {
			id: f.columna_id,
			nombre: f.columna_nombre ?? '',
			color: f.columna_color ?? '#136ac1',
			orden: f.columna_orden ?? 0,
			limite: f.columna_limite
		});
		if (!f.tarjeta_id || f.tarjeta_estado === 'archivada') continue;
		tarjetas.set(f.tarjeta_id, {
			id: f.tarjeta_id,
			columna_id: f.columna_id,
			titulo: f.tarjeta_titulo ?? '',
			descripcion: f.tarjeta_descripcion ?? '',
			etiqueta: f.tarjeta_etiqueta || null,
			fecha_vencimiento: f.tarjeta_fecha_vencimiento,
			orden: f.tarjeta_orden ?? 0,
			estado: f.tarjeta_estado ?? 'activa',
			prioridad: f.tarjeta_prioridad ?? 'baja',
			asignados: f.asignados ?? [],
			etiquetas: f.etiquetas_ids ?? [],
			checklist_total: f.checklist_total ?? 0,
			checklist_completados: f.checklist_completados ?? 0
		});
	}

	const nombres = new Map(personas.map((p) => [p.usuario_id, p.nombre]));
	const miembros: Miembro[] = integrantes
		.map((m) => ({ ...m, nombre: nombres.get(m.usuario_id) ?? 'Sin nombre' }))
		.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

	const porOrden = (a: { orden: number }, b: { orden: number }) => a.orden - b.orden;
	return {
		tablero,
		columnas: [...columnas.values()].sort(porOrden),
		tarjetas: [...tarjetas.values()].sort(porOrden),
		etiquetas,
		miembros,
		// Para sumar miembros, que solo puede hacerlo un admin
		personas: tablero.mi_rol === 'admin' ? personas : []
	};
}

async function exigirTarjeta(supabase: SupabaseClient, tablero: string, tarjeta: string) {
	const hallada = filas(
		await supabase.from('kanban_tarjetas').select('id').eq('id', tarjeta).eq('proyecto_id', tablero)
	);
	if (!hallada.length) error(404, 'La tarea no existe');
}

export async function leerTarjeta(
	supabase: SupabaseClient,
	usuario: string,
	tablero: string,
	tarjeta: string
): Promise<{ checklist: ItemChecklist[]; historial: Historial[] }> {
	await exigirTarjeta(supabase, tablero, tarjeta);
	const [checklist, historial] = await Promise.all([
		supabase
			.from('kanban_checklist_items')
			.select('id, texto, completado, orden')
			.eq('tarjeta_id', tarjeta)
			.eq('activo', true)
			.order('orden')
			.then((r) => filas<ItemChecklist>(r)),
		llamar<Historial[]>(supabase, 'kanban_historial_tarjeta', {
			p_tarjeta_id: tarjeta,
			p_usuario_id: usuario
		})
	]);
	// Sin los ids de usuario
	return {
		checklist,
		historial: historial.map(({ id, accion, detalle, creado_en, nombre }) => ({
			id,
			accion,
			detalle,
			creado_en,
			nombre
		}))
	};
}

export async function misTableros(supabase: SupabaseClient, usuario: string) {
	const [tableros, tareas, actividad] = await Promise.all([
		listarTableros(supabase, usuario),
		llamar<TareaAsignada[]>(supabase, 'kanban_mis_tarjetas_asignadas', { p_usuario_id: usuario }),
		llamar<Movimiento[]>(supabase, 'kanban_feed_actividad', {
			p_usuario_id: usuario,
			p_limit: 50
		})
	]);
	return { tableros, tareas, actividad };
}

export const analizar = (supabase: SupabaseClient, usuario: string, tablero: string) =>
	llamar<Analisis>(supabase, 'kanban_dashboard_proyecto', {
		p_proyecto_id: tablero,
		p_usuario_id: usuario
	});

// --- Datos que llegan del navegador ---

export type Cuerpo = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const invalido = (): never => error(400, 'Datos incompletos o no válidos');

export const uuid = (v: unknown): string =>
	typeof v === 'string' && UUID.test(v) ? v : invalido();

const texto = (v: unknown, maximo: number): string =>
	typeof v === 'string' ? v.trim().slice(0, maximo) : invalido();

const obligatorio = (v: unknown, maximo: number): string => texto(v, maximo) || invalido();

const entero = (v: unknown): number =>
	typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : invalido();

const color = (v: unknown): string =>
	typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : invalido();

const uno = <T extends string>(v: unknown, opciones: readonly T[]): T =>
	opciones.includes(v as T) ? (v as T) : invalido();

const dia = (v: unknown): string | null => {
	if (v === null || v === '') return null;
	return typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? v : invalido();
};

const limite = (v: unknown): number | null => (v === null ? null : entero(v) || null);

const listaDeIds = (v: unknown): string[] => (Array.isArray(v) ? v.map(uuid) : invalido());

const PRIORIDAD = ['baja', 'media', 'alta', 'urgente'] as const;
const ROL = ['admin', 'editor', 'viewer'] as const;

function datosTablero(c: Cuerpo) {
	return {
		p_nombre: obligatorio(c.nombre, 120),
		p_descripcion: texto(c.descripcion, 1000),
		p_color: color(c.color),
		p_clave: texto(c.clave, 3)
	};
}

export async function crearTablero(supabase: SupabaseClient, usuario: string, c: Cuerpo) {
	const id = await llamar<string>(supabase, 'kanban_crear_proyecto', {
		...datosTablero(c),
		p_icono: 'Users',
		p_usuario: usuario
	});
	const columnas = [
		['Pendiente', '#ef4444'],
		['En proceso', '#8b5cf6'],
		['Finalizado', '#10b981']
	];
	for (const [orden, [nombre, tono]] of columnas.entries()) {
		await llamar(supabase, 'kanban_crear_columna', {
			p_proyecto_id: id,
			p_nombre: nombre,
			p_color: tono,
			p_orden: orden,
			p_limite_tarjetas: null,
			p_creado_por: usuario
		});
	}
	return { id };
}

// --- Escritura ---

// Posición para dejar algo al final
async function siguienteOrden(
	supabase: SupabaseClient,
	tabla: 'kanban_tarjetas' | 'kanban_columnas',
	campo: 'columna_id' | 'proyecto_id',
	valor: string
) {
	const base = supabase.from(tabla).select('orden').eq(campo, valor);
	const activas =
		tabla === 'kanban_tarjetas' ? base.neq('estado', 'archivada') : base.eq('activo', true);
	const [ultima] = filas<{ orden: number }>(
		await activas.order('orden', { ascending: false }).limit(1)
	);
	return ultima ? ultima.orden + 1 : 0;
}

interface Contexto {
	supabase: SupabaseClient;
	usuario: string;
	tablero: Tablero;
}

function editarTarjeta(
	{ supabase, usuario }: Contexto,
	id: string,
	cambios: Record<string, unknown>
) {
	return llamar(supabase, 'kanban_editar_tarjeta', {
		p_id: id,
		p_titulo: null,
		p_descripcion: null,
		p_etiqueta: null,
		p_fecha_vencimiento: null,
		p_estado: null,
		p_prioridad: null,
		p_limpiar_fecha: false,
		p_modificado_por: usuario,
		...cambios
	});
}

async function alFinalDe({ supabase, usuario }: Contexto, tarjeta: string, columna: string) {
	await llamar(supabase, 'kanban_mover_tarjeta', {
		p_id: tarjeta,
		p_columna_destino_id: columna,
		p_nuevo_orden: await siguienteOrden(supabase, 'kanban_tarjetas', 'columna_id', columna),
		p_modificado_por: usuario
	});
}

const asignar = ({ supabase, usuario }: Contexto, tarjeta: string, asignados: string[]) =>
	llamar(supabase, 'kanban_asignar_tarjeta', {
		p_id: tarjeta,
		p_asignados: asignados,
		p_modificado_por: usuario
	});

// La función de la base no corta a quien no es miembro del tablero de la etiqueta: se controla acá
async function exigirEtiqueta({ supabase, tablero }: Contexto, etiqueta: string) {
	const hallada = filas(
		await supabase
			.from('kanban_etiquetas')
			.select('id')
			.eq('id', etiqueta)
			.eq('proyecto_id', tablero.id)
	);
	if (!hallada.length) error(404, 'La etiqueta no existe');
}

type Operacion = (ctx: Contexto, c: Cuerpo) => Promise<unknown>;

// Operaciones que solo puede hacer un admin del tablero
const DE_ADMIN: Record<string, Operacion> = {
	'tablero.editar': ({ supabase, usuario, tablero }, c) =>
		llamar(supabase, 'kanban_editar_proyecto', {
			p_id: tablero.id,
			...datosTablero(c),
			p_icono: null,
			p_usuario: usuario
		}),
	'tablero.archivar': ({ supabase, usuario, tablero }) =>
		llamar(supabase, 'kanban_archivar_proyecto', { p_id: tablero.id, p_usuario: usuario }),
	'miembro.agregar': ({ supabase, usuario, tablero }, c) =>
		llamar(supabase, 'kanban_agregar_miembro', {
			p_proyecto_id: tablero.id,
			p_usuario_id: uuid(c.usuario),
			p_rol: uno(c.rol, ROL),
			p_agregado_por: usuario
		}),
	'miembro.rol': ({ supabase, usuario, tablero }, c) =>
		llamar(supabase, 'kanban_editar_miembro', {
			p_proyecto_id: tablero.id,
			p_usuario_id: uuid(c.usuario),
			p_rol: uno(c.rol, ROL),
			p_modificado_por: usuario
		}),
	'miembro.quitar': ({ supabase, usuario, tablero }, c) =>
		llamar(supabase, 'kanban_eliminar_miembro', {
			p_proyecto_id: tablero.id,
			p_usuario_id: uuid(c.usuario),
			p_eliminado_por: usuario
		})
};

// Operaciones de admin o editor
const DE_EDITOR: Record<string, Operacion> = {
	'columna.crear': async ({ supabase, usuario, tablero }, c) =>
		llamar(supabase, 'kanban_crear_columna', {
			p_proyecto_id: tablero.id,
			p_nombre: obligatorio(c.nombre, 60),
			p_color: color(c.color),
			p_orden: await siguienteOrden(supabase, 'kanban_columnas', 'proyecto_id', tablero.id),
			p_limite_tarjetas: limite(c.limite),
			p_creado_por: usuario
		}),
	'columna.editar': ({ supabase, usuario }, c) =>
		llamar(supabase, 'kanban_editar_columna', {
			p_id: uuid(c.id),
			p_nombre: obligatorio(c.nombre, 60),
			p_color: color(c.color),
			p_orden: null,
			p_limite_tarjetas: limite(c.limite),
			p_modificado_por: usuario
		}),
	'columna.mover': ({ supabase, usuario }, c) =>
		llamar(supabase, 'kanban_mover_columna', {
			p_id: uuid(c.id),
			p_nuevo_orden: entero(c.orden),
			p_modificado_por: usuario
		}),
	'columna.eliminar': ({ supabase, usuario }, c) =>
		llamar(supabase, 'kanban_eliminar_columna', {
			p_id: uuid(c.id),
			p_mover_tarjetas_a: c.destino ? uuid(c.destino) : null,
			p_eliminado_por: usuario
		}),
	'tarjeta.crear': async (ctx, c) => {
		const columna = uuid(c.columna);
		const id = await llamar<string>(ctx.supabase, 'kanban_crear_tarjeta', {
			p_columna_id: columna,
			p_titulo: obligatorio(c.titulo, 200),
			p_descripcion: texto(c.descripcion, 5000),
			p_etiqueta: null,
			p_asignados: listaDeIds(c.asignados),
			p_fecha_vencimiento: dia(c.fecha),
			p_orden: await siguienteOrden(ctx.supabase, 'kanban_tarjetas', 'columna_id', columna),
			p_estado: 'activa',
			p_prioridad: uno(c.prioridad, PRIORIDAD),
			p_creado_por: ctx.usuario
		});
		return { id };
	},
	// Solo llega lo que cambió
	'tarjeta.guardar': async (ctx, c) => {
		const id = uuid(c.id);
		const cambios: Record<string, unknown> = {};
		if (c.titulo !== undefined) cambios.p_titulo = obligatorio(c.titulo, 200);
		if (c.descripcion !== undefined) cambios.p_descripcion = texto(c.descripcion, 5000);
		if (c.prioridad !== undefined) cambios.p_prioridad = uno(c.prioridad, PRIORIDAD);
		if (c.fecha !== undefined) {
			const vence = dia(c.fecha);
			cambios.p_fecha_vencimiento = vence;
			cambios.p_limpiar_fecha = vence === null;
		}
		if (Object.keys(cambios).length) await editarTarjeta(ctx, id, cambios);
		if (c.asignados !== undefined) await asignar(ctx, id, listaDeIds(c.asignados));
		if (c.columna !== undefined) await alFinalDe(ctx, id, uuid(c.columna));
	},
	'tarjeta.mover': ({ supabase, usuario }, c) =>
		llamar(supabase, 'kanban_mover_tarjeta', {
			p_id: uuid(c.id),
			p_columna_destino_id: uuid(c.columna),
			p_nuevo_orden: entero(c.orden),
			p_modificado_por: usuario
		}),
	// Completar la pasa además a la última columna
	'tarjeta.completar': async (ctx, c) => {
		const id = uuid(c.id);
		const completada = c.completada === true;
		await exigirTarjeta(ctx.supabase, ctx.tablero.id, id);
		await editarTarjeta(ctx, id, { p_estado: completada ? 'completada' : 'activa' });
		if (!completada) return;
		const [ultima] = filas<{ id: string }>(
			await ctx.supabase
				.from('kanban_columnas')
				.select('id')
				.eq('proyecto_id', ctx.tablero.id)
				.eq('activo', true)
				.order('orden', { ascending: false })
				.limit(1)
		);
		const [actual] = filas<{ columna_id: string }>(
			await ctx.supabase.from('kanban_tarjetas').select('columna_id').eq('id', id)
		);
		if (ultima && actual && ultima.id !== actual.columna_id) await alFinalDe(ctx, id, ultima.id);
	},
	'tarjeta.archivar': (ctx, c) => editarTarjeta(ctx, uuid(c.id), { p_estado: 'archivada' }),
	'item.crear': ({ supabase, usuario }, c) =>
		llamar(supabase, 'kanban_crear_checklist_item', {
			p_tarjeta_id: uuid(c.tarjeta),
			p_texto: obligatorio(c.texto, 300),
			p_orden: entero(c.orden),
			p_creado_por: usuario
		}),
	'item.marcar': ({ supabase, usuario }, c) =>
		llamar(supabase, 'kanban_toggle_checklist_item', {
			p_id: uuid(c.id),
			p_modificado_por: usuario
		}),
	'item.eliminar': ({ supabase, usuario }, c) =>
		llamar(supabase, 'kanban_eliminar_checklist_item', {
			p_id: uuid(c.id),
			p_eliminado_por: usuario
		}),
	'etiqueta.crear': ({ supabase, usuario, tablero }, c) =>
		llamar(supabase, 'kanban_crear_etiqueta', {
			p_proyecto_id: tablero.id,
			p_nombre: obligatorio(c.nombre, 30),
			p_color: color(c.color),
			p_usuario: usuario
		}),
	'etiqueta.eliminar': async (ctx, c) => {
		const id = uuid(c.id);
		await exigirEtiqueta(ctx, id);
		await llamar(ctx.supabase, 'kanban_eliminar_etiqueta', {
			p_etiqueta_id: id,
			p_usuario: ctx.usuario
		});
	},
	'etiqueta.poner': ({ supabase, usuario }, c) =>
		llamar(supabase, 'kanban_asignar_etiqueta_tarjeta', {
			p_tarjeta_id: uuid(c.tarjeta),
			p_etiqueta_id: uuid(c.etiqueta),
			p_usuario: usuario
		}),
	'etiqueta.quitar': ({ supabase, usuario }, c) =>
		llamar(supabase, 'kanban_quitar_etiqueta_tarjeta', {
			p_tarjeta_id: uuid(c.tarjeta),
			p_etiqueta_id: uuid(c.etiqueta),
			p_usuario: usuario
		})
};

export async function operar(
	supabase: SupabaseClient,
	usuario: string,
	tableroId: string,
	cuerpo: Cuerpo
) {
	const nombre = typeof cuerpo.op === 'string' ? cuerpo.op : '';
	const deAdmin = Object.hasOwn(DE_ADMIN, nombre);
	const tabla = deAdmin ? DE_ADMIN : DE_EDITOR;
	if (!Object.hasOwn(tabla, nombre)) invalido();

	const tablero = await buscarTablero(supabase, usuario, uuid(tableroId));
	if (deAdmin ? tablero.mi_rol !== 'admin' : !puedeEscribir(tablero.mi_rol)) {
		error(403, 'No tenés permiso para hacer eso en este tablero.');
	}
	return (await tabla[nombre]?.({ supabase, usuario, tablero }, cuerpo)) ?? null;
}
