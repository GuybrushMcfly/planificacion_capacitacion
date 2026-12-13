import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { GESTIONAR_TABLEROS, puede } from '#lib/menu.ts';
import { misTableros } from '#lib/server/tableros.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';

// El acceso ("Mis tableros") lo controla hooks.server.ts
export const load: PageServerLoad = async ({ cookies, locals }) => {
	if (!locals.user) error(401, 'Sesión vencida');
	return {
		...(await misTableros(clienteUsuario(cookies), locals.user.id)),
		// Sin esto no puede abrir un tablero: se muestran sin enlace
		puedeAbrir: puede(locals.menu, GESTIONAR_TABLEROS)
	};
};
