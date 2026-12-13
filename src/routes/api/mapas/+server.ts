import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { AGREGAR_MAPA, puede } from '#lib/menu.ts';
import { guardarMapa, type DatosMapa } from '#lib/server/mapas.ts';

// Crear un mapa. La sesión y "Ver mapas" ya los validó hooks.server.ts
export const POST: RequestHandler = async ({ request, cookies, locals }) => {
	if (!puede(locals.menu, AGREGAR_MAPA)) error(403, 'No podés crear mapas');
	const cuerpo = (await request.json().catch(() => null)) as {
		datos?: DatosMapa;
		tema?: string;
		titulo?: string;
	} | null;
	if (!cuerpo?.datos?.nodeData?.id) error(400, 'Datos incompletos');

	return json(await guardarMapa(cookies, null, cuerpo.datos, null, cuerpo.tema, cuerpo.titulo));
};
