import type { LayoutServerLoad } from './$types';
import { APP_ID } from '#lib/app.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';
import type { Novedad } from '#lib/ui/novedades.ts';

// El menú superior y los avisos sin leer. El acceso se controla en hooks.server.ts, no acá
export const load: LayoutServerLoad = async ({ locals, cookies }) => {
	if (!locals.user) return { menu: locals.menu, novedades: [] };
	const respuesta = await clienteUsuario(cookies).rpc('novedades_pendientes', {
		p_app_id: APP_ID
	});
	// Sin avisos la app funciona igual
	if (respuesta.error) console.error('novedades_pendientes:', respuesta.error.message);
	return { menu: locals.menu, novedades: (respuesta.data ?? []) as Novedad[] };
};
