import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { analizar, listarTableros } from '#lib/server/tableros.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';

// El acceso ("Análisis tableros") lo controla hooks.server.ts
export const load: PageServerLoad = async ({ url, cookies, locals }) => {
	if (!locals.user) error(401, 'Sesión vencida');
	const supabase = clienteUsuario(cookies);
	const tableros = (await listarTableros(supabase, locals.user.id))
		.map(({ id, nombre }) => ({ id, nombre }))
		.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

	const elegido = tableros.find((t) => t.id === url.searchParams.get('tablero'))?.id ?? '';
	return {
		tableros,
		elegido,
		analisis: elegido ? await analizar(supabase, locals.user.id, elegido) : null
	};
};
