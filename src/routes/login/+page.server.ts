import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import { APP_ID } from '#lib/app.ts';
import { validarCuil } from '#lib/cuil.ts';
import { leerMenu } from '#lib/server/menu.ts';
import { clienteServicio, clienteUsuario } from '#lib/server/supabase.ts';
import {
	BLOQUEO_SEGUNDOS,
	limpiarIntentos,
	mensajeBloqueo,
	reservarIntento
} from '#lib/server/loginIntentos.ts';
import { registrarLogin, registrarLoginFallido } from '#lib/server/registroLogin.ts';
import { verificarTurnstile } from '#lib/server/turnstile.ts';

const DIAS_VIGENCIA_PASSWORD = 120;

// Fila que devuelve la función validar_login
interface UsuarioLogin {
	usuario_id: string;
	email: string;
	tiene_acceso: boolean;
	cambio_password: boolean | null;
	fecha_ultimo_password: string | null;
}

function passwordVencida(fechaUltimo: string | null): boolean {
	const fecha = fechaUltimo ? new Date(fechaUltimo).getTime() : NaN;
	if (Number.isNaN(fecha)) return true;
	return (Date.now() - fecha) / (1000 * 60 * 60 * 24) > DIAS_VIGENCIA_PASSWORD;
}

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
};

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		const form = await request.formData();
		const texto = (campo: string) => {
			const valor = form.get(campo);
			return typeof valor === 'string' ? valor : '';
		};
		const cuil = texto('cuil').trim();
		const password = texto('password');

		if (!validarCuil(cuil) || !password) {
			return fail(400, { error: 'Revisá el CUIL/CUIT y la contraseña.' });
		}

		let ip = 'desconocida';
		try {
			ip = getClientAddress();
		} catch {
			// sin IP disponible
		}
		const origen = { cuil, ip, userAgent: request.headers.get('user-agent') };

		// Antes de reservar el intento: un bot no gasta los intentos de nadie
		const ipReal = ip === 'desconocida' ? null : ip;
		if (!(await verificarTurnstile(form.get('turnstileToken'), ipReal))) {
			return fail(400, { error: 'No se pudo verificar que seas una persona. Volvé a intentar.' });
		}

		const reserva = await reservarIntento(cuil);
		if (!reserva.permitido) {
			await registrarLoginFallido(origen, 'bloqueado');
			return fail(429, { error: mensajeBloqueo(reserva.segundosBloqueo) });
		}

		async function credencialesInvalidas(usuarioId: string | null) {
			await registrarLoginFallido(origen, 'credenciales', usuarioId);
			const quedan = reserva.intentosRestantes;
			if (quedan === 0) return fail(429, { error: mensajeBloqueo(BLOQUEO_SEGUNDOS) });
			return fail(401, {
				error:
					quedan === null
						? 'Credenciales inválidas.'
						: `Credenciales inválidas. Intentos restantes: ${quedan}`
			});
		}

		const servicio = clienteServicio();
		const { data, error } = (await servicio.rpc('validar_login', {
			p_cuil: cuil,
			p_app_id: APP_ID
		})) as { data: UsuarioLogin[] | null; error: { message: string } | null };
		if (error) console.error('validar_login:', error.message);
		const usuario = data?.[0];
		if (!usuario) return credencialesInvalidas(null);

		const supabase = clienteUsuario(cookies);
		const { error: authError } = await supabase.auth.signInWithPassword({
			email: usuario.email,
			password
		});
		if (authError) return credencialesInvalidas(usuario.usuario_id);

		await limpiarIntentos(cuil);

		// El acceso se informa recién con la contraseña correcta, para no revelar quién existe.
		// scope 'local': solo cierra esta sesión, no las de las otras apps.
		if (!usuario.tiene_acceso || !(await leerMenu(supabase, usuario.usuario_id)).length) {
			await registrarLoginFallido(origen, 'sin_acceso', usuario.usuario_id);
			await supabase.auth.signOut({ scope: 'local' });
			return fail(403, { error: 'No tenés acceso a esta aplicación.' });
		}

		if (usuario.cambio_password === false || passwordVencida(usuario.fecha_ultimo_password)) {
			await supabase.auth.signOut({ scope: 'local' });
			return fail(403, {
				error: 'Tenés que cambiar tu contraseña. Hacelo en SICaP y volvé a ingresar.'
			});
		}

		// Una sola sesión por persona entre todas las apps
		const sessionId = crypto.randomUUID();
		await servicio.from('sesiones_activas').delete().eq('usuario_id', usuario.usuario_id);
		const { error: errorSesion } = await servicio.from('sesiones_activas').insert({
			usuario_id: usuario.usuario_id,
			session_id: sessionId,
			app_id: APP_ID,
			ultima_actividad: new Date().toISOString()
		});
		if (errorSesion) {
			console.error('sesiones_activas:', errorSesion.message);
			return fail(500, { error: 'Error interno. Volvé a intentar.' });
		}

		await registrarLogin(origen, usuario.usuario_id);

		cookies.set('app_session_id', sessionId, {
			httpOnly: true,
			secure: !dev,
			sameSite: 'lax',
			path: '/',
			maxAge: 60 * 60 * 8
		});

		redirect(303, '/');
	}
};
