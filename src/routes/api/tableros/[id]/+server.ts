import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { operar, type Cuerpo } from '#lib/server/tableros.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';

// Todo lo que se cambia dentro de un tablero: el cuerpo dice la operación en "op"
export const POST: RequestHandler = async ({ params, request, cookies, locals }) => {
	const cuerpo = (await request.json().catch(() => null)) as Cuerpo | null;
	if (!locals.user || !cuerpo) error(400, 'Datos incompletos');
	return json(await operar(clienteUsuario(cookies), locals.user.id, params.id, cuerpo));
};
