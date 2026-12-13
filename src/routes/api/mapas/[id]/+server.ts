import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { guardarMapa, type DatosMapa } from '#lib/server/mapas.ts';

// La sesión y el acceso ya los validó hooks.server.ts; el permiso sobre el mapa lo decide la base
export const PUT: RequestHandler = async ({ params, request, cookies }) => {
	const cuerpo = (await request.json().catch(() => null)) as {
		datos?: DatosMapa;
		tema?: string;
		titulo?: string;
		modificadoEn?: string;
	} | null;
	if (!cuerpo?.datos?.nodeData?.id || !cuerpo.modificadoEn) error(400, 'Datos incompletos');

	return json(
		await guardarMapa(
			cookies,
			params.id,
			cuerpo.datos,
			cuerpo.modificadoEn,
			cuerpo.tema,
			cuerpo.titulo
		)
	);
};
