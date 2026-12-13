import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { clienteUsuario } from '#lib/server/supabase.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// La función de la base toma a la persona de la sesión: nadie puede marcar por otra
export const POST: RequestHandler = async ({ request, cookies, locals }) => {
	if (!locals.user) error(401, 'Sesión vencida');
	const cuerpo = (await request.json().catch(() => null)) as { ids?: unknown } | null;
	const ids = Array.isArray(cuerpo?.ids)
		? cuerpo.ids.filter((id): id is string => typeof id === 'string' && UUID.test(id))
		: [];
	if (!ids.length) error(400, 'Datos incompletos');

	const { error: fallo } = await clienteUsuario(cookies).rpc('novedades_marcar_leidas', {
		p_ids: ids
	});
	if (fallo) {
		console.error('novedades_marcar_leidas:', fallo.message);
		error(500, 'Error interno');
	}
	return json({});
};
