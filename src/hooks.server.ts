import type { Cookies } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { error, redirect } from '@sveltejs/kit';
import { APP_ID, TIMEOUT_MINUTOS } from '#lib/app.ts';
import {
	ANALISIS_TABLEROS,
	GESTIONAR_TABLEROS,
	MIS_TABLEROS,
	puede,
	VER_MAPAS,
	type FilaMenu
} from '#lib/menu.ts';
import { leerMenu } from '#lib/server/menu.ts';
import { clienteServicio, clienteUsuario } from '#lib/server/supabase.ts';

// Toda ruta exige sesión y alguna acción de la app, salvo las de esta lista
const RUTAS_PUBLICAS = ['/login', '/logout'];

// Acción que exige cada ruta; vale la primera que coincide
const REGLAS = [
	{ ruta: /^\/(api\/)?mapas(\/|$)/, permiso: VER_MAPAS },
	{ ruta: /^\/tableros\/mis-tableros(\/|$)/, permiso: MIS_TABLEROS },
	{ ruta: /^\/tableros\/analisis(\/|$)/, permiso: ANALISIS_TABLEROS },
	{ ruta: /^\/(api\/)?tableros(\/|$)/, permiso: GESTIONAR_TABLEROS }
];

function limpiarCookies(cookies: Cookies) {
	for (const c of cookies.getAll()) {
		if (c.name === 'app_session_id' || c.name.startsWith('sb-')) {
			cookies.delete(c.name, { path: '/' });
		}
	}
}

async function usuarioConAcceso(
	cookies: Cookies
): Promise<{ id: string; menu: FilaMenu[] } | null> {
	const sessionId = cookies.get('app_session_id');
	if (!sessionId) return null;

	const supabase = clienteUsuario(cookies);
	const {
		data: { user }
	} = await supabase.auth.getUser();
	if (!user) return null;

	const servicio = clienteServicio();
	const { data } = await servicio
		.from('sesiones_activas')
		.select('ultima_actividad')
		.eq('session_id', sessionId)
		.eq('usuario_id', user.id)
		.eq('app_id', APP_ID)
		.maybeSingle();
	const sesion: { ultima_actividad: string } | null = data;
	if (!sesion) return null;

	const inactivoMin = (Date.now() - new Date(sesion.ultima_actividad).getTime()) / 60000;
	if (inactivoMin > TIMEOUT_MINUTOS) {
		await servicio.from('sesiones_activas').delete().eq('session_id', sessionId);
		return null;
	}

	// Se mira en cada pedido: si le quitan las acciones, deja de entrar en el momento
	const menu = await leerMenu(supabase, user.id);
	if (!menu.length) return null;

	return { id: user.id, menu };
}

export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	const publica = RUTAS_PUBLICAS.includes(path);

	const acceso = await usuarioConAcceso(event.cookies);
	event.locals.user = acceso && { id: acceso.id };
	event.locals.menu = acceso?.menu ?? [];

	if (!event.locals.user && !publica) {
		if (event.cookies.get('app_session_id')) limpiarCookies(event.cookies);
		if (path.startsWith('/api/')) error(401, 'Sesión vencida');
		redirect(303, '/login');
	}

	// Por id de ruta y no por la dirección escrita, que puede venir codificada
	const ruta = event.route.id ?? '';
	const regla = REGLAS.find((r) => r.ruta.test(ruta));
	if (regla && !puede(event.locals.menu, regla.permiso)) {
		if (path.startsWith('/api/')) error(403, 'No tenés acceso');
		redirect(303, '/');
	}

	return resolve(event);
};
