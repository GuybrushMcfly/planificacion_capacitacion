// Tableros compartidos con SICaP: en la base se llaman "proyectos" (kanban_*)

export type Rol = 'admin' | 'editor' | 'viewer';
export type Prioridad = 'baja' | 'media' | 'alta' | 'urgente';

export interface Tablero {
	id: string;
	nombre: string;
	descripcion: string | null;
	color: string | null;
	clave: string | null;
	mi_rol: Rol;
	total_tarjetas: number;
	total_miembros: number;
}

export interface DatosTablero {
	nombre: string;
	descripcion: string;
	color: string;
	clave: string;
}

export interface DatosColumna {
	nombre: string;
	color: string;
	limite: number | null;
}

export interface Columna {
	id: string;
	nombre: string;
	color: string;
	orden: number;
	limite: number | null;
}

export interface Tarjeta {
	id: string;
	columna_id: string;
	titulo: string;
	descripcion: string;
	// Texto libre de las tarjetas viejas
	etiqueta: string | null;
	fecha_vencimiento: string | null;
	orden: number;
	estado: string;
	prioridad: Prioridad;
	asignados: string[];
	etiquetas: string[];
	checklist_total: number;
	checklist_completados: number;
}

export interface Etiqueta {
	id: string;
	nombre: string;
	color: string | null;
}

export interface Persona {
	usuario_id: string;
	nombre: string;
}

export interface Miembro extends Persona {
	rol: Rol;
}

export interface ItemChecklist {
	id: string;
	texto: string;
	completado: boolean;
	orden: number;
}

export interface Actividad {
	id: string;
	accion: string;
	detalle: Record<string, unknown>;
	creado_en: string;
}

export interface Historial extends Actividad {
	nombre: string;
}

export interface Movimiento extends Actividad {
	usuario_nombre: string;
	proyecto_id: string;
	proyecto_nombre: string;
	tarjeta_id: string | null;
	tarjeta_titulo: string | null;
}

export interface TareaAsignada {
	tarjeta_id: string;
	tarjeta_titulo: string;
	tarjeta_estado: string;
	tarjeta_prioridad: Prioridad;
	tarjeta_fecha_vencimiento: string | null;
	columna_nombre: string;
	columna_color: string | null;
	proyecto_id: string;
	proyecto_nombre: string;
}

export interface ResumenTarjeta {
	id: string;
	titulo: string;
	prioridad: Prioridad;
	fecha_vencimiento: string | null;
	columna_id: string;
	// Nombres, no ids
	asignados?: string[];
}

export interface Analisis {
	totales: {
		total: number;
		completadas: number;
		pendientes: number;
		vencidas: number;
		proximas_a_vencer: number;
		urgentes: number;
		sin_asignar: number;
		porcentaje_completado: number;
	};
	miembros: {
		usuario_id: string;
		nombre: string;
		total: number;
		completadas: number;
		pendientes: number;
		vencidas: number;
		urgentes: number;
	}[];
	por_columna: {
		columna_id: string;
		nombre: string;
		color: string | null;
		total: number;
		completadas: number;
		pendientes: number;
	}[];
	vencidas: ResumenTarjeta[];
	proximas_a_vencer: ResumenTarjeta[];
	urgentes: ResumenTarjeta[];
	sin_asignar: ResumenTarjeta[];
}

export const puedeEscribir = (rol: Rol) => rol === 'admin' || rol === 'editor';
