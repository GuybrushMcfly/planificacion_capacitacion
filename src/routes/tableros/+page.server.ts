import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { listarTableros } from '#lib/server/tableros.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';

// El acceso ("Gestionar tableros") lo controla hooks.server.ts
export const load: PageServerLoad = async ({ cookies, locals, depends }) => {
	depends('app:tableros');
	if (!locals.user) error(401, 'Sesión vencida');
	return { tableros: await listarTableros(clienteUsuario(cookies), locals.user.id) };
};
