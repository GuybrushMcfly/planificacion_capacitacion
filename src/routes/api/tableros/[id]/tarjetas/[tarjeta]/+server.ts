import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { leerTarjeta, uuid } from '#lib/server/tableros.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';

// Checklist e historial de una tarea, que se piden al abrirla
export const GET: RequestHandler = async ({ params, cookies, locals }) => {
	if (!locals.user) error(401, 'Sesión vencida');
	const supabase = clienteUsuario(cookies);
	return json(await leerTarjeta(supabase, locals.user.id, uuid(params.id), uuid(params.tarjeta)));
};
