import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { clienteServicio } from '#lib/server/supabase.ts';

// La sesión, el acceso y el vencimiento ya los validó hooks.server.ts
export const POST: RequestHandler = async ({ locals }) => {
	if (!locals.user) error(401, 'Sesión vencida');

	const { error: fallo } = await clienteServicio()
		.from('sesiones_activas')
		.update({ ultima_actividad: new Date().toISOString() })
		.eq('usuario_id', locals.user.id);
	if (fallo) error(500, 'Error interno');

	return json({ ok: true });
};
