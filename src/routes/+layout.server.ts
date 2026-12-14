import type { LayoutServerLoad } from './$types';
import { APP_ID } from '#lib/app.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';
import type { Novedad } from '#lib/ui/novedades.ts';

interface Perfil {
	apellido_nombre: string | null;
	apellido: string | null;
	nombre: string | null;
}

// El menú superior, el nombre del encabezado y los avisos sin leer. El acceso se controla en hooks.server.ts, no acá
export const load: LayoutServerLoad = async ({ locals, cookies }) => {
	if (!locals.user) return { menu: locals.menu, novedades: [], usuario: '' };
	const cliente = clienteUsuario(cookies);
	const [respuesta, datos] = await Promise.all([
		cliente.rpc('novedades_pendientes', { p_app_id: APP_ID }),
		cliente.rpc('get_mis_datos_inicio')
	]);
	// Sin avisos la app funciona igual
	if (respuesta.error) console.error('novedades_pendientes:', respuesta.error.message);
	// El nombre es decorativo: si falla, el encabezado queda sin él
	if (datos.error) console.error('get_mis_datos_inicio:', datos.error.message);
	const perfil = (datos.data as Perfil[] | null)?.[0];
	const usuario =
		[perfil?.nombre, perfil?.apellido].filter(Boolean).join(' ') || (perfil?.apellido_nombre ?? '');
	return { menu: locals.menu, novedades: (respuesta.data ?? []) as Novedad[], usuario };
};
