// El menú sale de la vista v_menu_usuario: cada módulo es un menú y sus acciones, los ítems

export interface FilaMenu {
	modulo_id: string;
	modulo: string;
	accion_id: string;
	accion: string;
	nombre_menu: string;
	estado: string;
}

export interface Permiso {
	modulo: string;
	accion: string;
}

export const VER_MAPAS: Permiso = { modulo: 'Mapas mentales', accion: 'Ver mapas' };
export const AGREGAR_MAPA: Permiso = { modulo: 'Mapas mentales', accion: 'Agregar mapa' };

export const MIS_TABLEROS: Permiso = { modulo: 'Tableros', accion: 'Mis tableros' };
export const GESTIONAR_TABLEROS: Permiso = { modulo: 'Tableros', accion: 'Gestionar tableros' };
export const ANALISIS_TABLEROS: Permiso = { modulo: 'Tableros', accion: 'Análisis tableros' };

// Pantalla de cada ítem, con clave "Módulo::Acción". Lo que no figura acá igual aparece en el
// menú, pero deshabilitado.
const DESTINOS = {
	'Mapas mentales::Ver mapas': '/mapas',
	'Mapas mentales::Agregar mapa': '/mapas/nuevo',
	'Tableros::Mis tableros': '/tableros/mis-tableros',
	'Tableros::Gestionar tableros': '/tableros',
	'Tableros::Análisis tableros': '/tableros/analisis'
} as const;

export function destinoDe({ modulo, accion, estado }: FilaMenu) {
	const clave = `${modulo}::${accion}`;
	if (estado !== 'habilitada' || !Object.hasOwn(DESTINOS, clave)) return null;
	return DESTINOS[clave as keyof typeof DESTINOS];
}

export function puede(menu: FilaMenu[], { modulo, accion }: Permiso): boolean {
	return menu.some((f) => f.modulo === modulo && f.accion === accion && f.estado === 'habilitada');
}

export function agrupar(menu: FilaMenu[]) {
	const porNombre = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base' });
	return [...Map.groupBy(menu, (f) => f.modulo)]
		.sort(([a], [b]) => porNombre(a, b))
		.map(([modulo, filas]) => ({
			modulo,
			acciones: filas.toSorted((a, b) => porNombre(a.nombre_menu, b.nombre_menu))
		}));
}
