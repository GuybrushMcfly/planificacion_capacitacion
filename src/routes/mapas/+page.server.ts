import type { Actions, PageServerLoad } from './$types';
import { AGREGAR_MAPA, puede } from '#lib/menu.ts';
import { claveTema } from '#lib/mapas/tema.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';
import { fallar } from '#lib/server/mapas.ts';

interface FilaMapa {
	id: string;
	titulo: string;
	tema: string;
	creado_por: string;
	modificado_en: string;
}

export const load: PageServerLoad = async ({ cookies, locals }) => {
	// Las reglas de la base devuelven solo los mapas donde la persona es miembro
	const { data, error: fallo } = await clienteUsuario(cookies)
		.from('planificacion_mapas')
		.select('id, titulo, tema, creado_por, modificado_en')
		.eq('archivado', false)
		.order('modificado_en', { ascending: false });
	if (fallo) fallar(fallo.message);
	const filas: FilaMapa[] = data ?? [];
	return {
		puedeAgregar: puede(locals.menu, AGREGAR_MAPA),
		mapas: filas.map(({ creado_por, tema, ...mapa }) => ({
			...mapa,
			tema: claveTema(tema),
			// Solo quien lo creó puede eliminarlo
			propio: creado_por === locals.user?.id
		}))
	};
};

export const actions: Actions = {
	eliminar: async ({ cookies, request }) => {
		const id = (await request.formData()).get('id');
		if (typeof id !== 'string') return;
		const { error } = await clienteUsuario(cookies).rpc('planificacion_mapas_eliminar', {
			p_mapa_id: id
		});
		if (error) fallar(error.message);
	}
};
