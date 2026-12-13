import type { Actividad, Prioridad, Rol } from './tipos.ts';

const ZONA = 'America/Argentina/Buenos_Aires';

export const COLORES = [
	'#154d71',
	'#136ac1',
	'#6366f1',
	'#8b5cf6',
	'#10b981',
	'#f59e0b',
	'#ef4444',
	'#ec4899',
	'#64748b'
];

export const ROLES: Record<Rol, string> = { admin: 'Admin', editor: 'Editor', viewer: 'Lector' };

export const PRIORIDADES: Record<
	Prioridad,
	{ nombre: string; clase: string; orden: number; fondo: string; texto: string }
> = {
	urgente: {
		nombre: 'Urgente',
		clase: 'bg-red-100 text-red-800',
		orden: 0,
		fondo: '#dc2626',
		texto: '#fff'
	},
	alta: {
		nombre: 'Alta',
		clase: 'bg-orange-100 text-orange-800',
		orden: 1,
		fondo: '#c2410c',
		texto: '#fff'
	},
	media: {
		nombre: 'Media',
		clase: 'bg-yellow-100 text-yellow-800',
		orden: 2,
		fondo: '#facc15',
		texto: '#422006'
	},
	baja: {
		nombre: 'Baja',
		clase: 'bg-slate-100 text-slate-600',
		orden: 3,
		fondo: '#64748b',
		texto: '#fff'
	}
};

// AAAA-MM-DD del día actual en Argentina
export const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date());

// Sin new Date(): con una fecha sola restaría un día
export const fecha = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');

export const diasHasta = (iso: string) =>
	Math.round((Date.parse(iso.slice(0, 10)) - Date.parse(hoy())) / 86_400_000);

export const vencida = (iso: string | null, estado: string) =>
	iso !== null && estado !== 'completada' && diasHasta(iso) < 0;

// La base guarda la hora en UTC y sin zona
export const momento = (iso: string) =>
	new Date(/(Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : `${iso}Z`).toLocaleString('es-AR', {
		timeZone: ZONA,
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit'
	});

export const iniciales = (nombre: string) =>
	nombre
		.split(/[\s,]+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((p) => p.charAt(0).toUpperCase())
		.join('');

const texto = (valor: unknown) => (typeof valor === 'string' ? valor : '');
const prioridad = (valor: unknown) =>
	Object.hasOwn(PRIORIDADES, texto(valor)) ? PRIORIDADES[valor as Prioridad].nombre : texto(valor);

// Frase que sigue al nombre de la persona
export function frase({ accion, detalle }: Actividad): string {
	switch (accion) {
		case 'creo_tarjeta':
			return 'creó la tarea';
		case 'edito_tarjeta':
			return 'editó la tarea';
		case 'movio_tarjeta':
			return `movió la tarea a "${texto(detalle.columna_destino)}"`;
		case 'archivo_tarjeta':
			return 'archivó la tarea';
		case 'asigno_tarjeta':
			return 'cambió las personas asignadas';
		case 'cambio_prioridad':
			return `cambió la prioridad a ${prioridad(detalle.prioridad_nueva)}`;
		case 'cambio_fecha_vencimiento':
			return detalle.fecha_nueva
				? `cambió el vencimiento al ${fecha(texto(detalle.fecha_nueva))}`
				: 'quitó el vencimiento';
		case 'cambio_estado':
			if (detalle.estado_nuevo === 'completada') return 'completó la tarea';
			if (detalle.estado_nuevo === 'activa') return 'reactivó la tarea';
			if (detalle.estado_nuevo === 'archivada') return 'archivó la tarea';
			return 'cambió el estado de la tarea';
		case 'completo_checklist':
			return 'completó un ítem del checklist';
		case 'agrego_comentario':
			return 'comentó';
		default:
			return 'hizo un cambio';
	}
}
