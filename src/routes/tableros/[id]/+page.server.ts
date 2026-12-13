import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { leerTablero, uuid } from '#lib/server/tableros.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';

// El acceso ("Gestionar tableros") lo controla hooks.server.ts; ser miembro, leerTablero
export const load: PageServerLoad = async ({ params, cookies, locals, depends }) => {
	depends('app:tablero');
	if (!locals.user) error(401, 'Sesión vencida');
	return leerTablero(clienteUsuario(cookies), locals.user.id, uuid(params.id));
};
