import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { crearTablero, type Cuerpo } from '#lib/server/tableros.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';

// Crear un tablero. La sesión y "Gestionar tableros" ya los validó hooks.server.ts
export const POST: RequestHandler = async ({ request, cookies, locals }) => {
	const cuerpo = (await request.json().catch(() => null)) as Cuerpo | null;
	if (!locals.user || !cuerpo) error(400, 'Datos incompletos');
	return json(await crearTablero(clienteUsuario(cookies), locals.user.id, cuerpo));
};
