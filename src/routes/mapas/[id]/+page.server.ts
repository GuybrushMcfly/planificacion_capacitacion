import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { aArbol, type FilaNodo } from '#lib/mapas/arbol.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';
import { fallar } from '#lib/server/mapas.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Mapa {
	id: string;
	titulo: string;
	tema: string;
	flechas: unknown[];
	resumenes: unknown[];
	modificado_en: string;
}

export const load: PageServerLoad = async ({ params, cookies }) => {
	if (!UUID.test(params.id)) error(404, 'El mapa no existe');
	const supabase = clienteUsuario(cookies);

	const cabecera = await supabase
		.from('planificacion_mapas')
		.select('id, titulo, tema, flechas, resumenes, modificado_en')
		.eq('id', params.id)
		.eq('archivado', false)
		.maybeSingle();
	if (cabecera.error) fallar(cabecera.error.message);
	const mapa: Mapa | null = cabecera.data;
	if (!mapa) error(404, 'El mapa no existe');

	// Se pide de a 1000 porque la API corta ahí
	const filas: FilaNodo[] = [];
	for (let desde = 0; ; desde += 1000) {
		const { data, error: fallo } = await supabase
			.from('planificacion_mapas_nodos')
			.select('*')
			.eq('mapa_id', params.id)
			.order('id')
			.range(desde, desde + 999);
		if (fallo) fallar(fallo.message);
		filas.push(...((data ?? []) as FilaNodo[]));
		if ((data?.length ?? 0) < 1000) break;
	}

	// La base ya impide que un lector guarde; esto es para mostrarle el mapa sin edición
	const rol = await supabase.rpc('planificacion_mapas_obtener_rol', { p_mapa_id: params.id });
	if (rol.error) fallar(rol.error.message);

	const nodeData = aArbol(filas);
	if (!nodeData) fallar('mapa sin caja central');

	return {
		id: mapa.id,
		titulo: mapa.titulo,
		tema: mapa.tema,
		soloLectura: rol.data !== 'dueno' && rol.data !== 'editor',
		propio: rol.data === 'dueno',
		modificadoEn: mapa.modificado_en,
		datos: { nodeData, arrows: mapa.flechas, summaries: mapa.resumenes }
	};
};
