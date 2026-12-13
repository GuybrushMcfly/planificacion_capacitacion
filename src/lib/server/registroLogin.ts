import { APP_ID } from '#lib/app.ts';
import { clienteServicio } from './supabase.ts';

export type MotivoFallo = 'credenciales' | 'sin_acceso' | 'bloqueado';

interface Origen {
	cuil: string;
	ip: string;
	userAgent: string | null;
}

function detectarDispositivo(userAgent: string | null) {
	if (!userAgent) return 'desconocido';
	const ua = userAgent.toLowerCase();
	if (/ipad|tablet/.test(ua) || (/android/.test(ua) && !/mobile/.test(ua))) return 'tablet';
	if (/mobi|iphone|ipod|android/.test(ua)) return 'movil';
	return 'escritorio';
}

// El registro es secundario: si falla no corta el ingreso
async function anotar(tabla: string, origen: Origen, extra: Record<string, unknown>) {
	try {
		const { error } = await clienteServicio()
			.from(tabla)
			.insert({
				...extra,
				cuil: origen.cuil,
				app_id: APP_ID,
				ip: origen.ip,
				dispositivo: detectarDispositivo(origen.userAgent),
				user_agent: origen.userAgent?.slice(0, 500) ?? null
			});
		if (error) console.error(`${tabla}:`, error.message);
	} catch (err) {
		console.error(`${tabla}:`, err instanceof Error ? err.message : err);
	}
}

export function registrarLogin(origen: Origen, usuarioId: string) {
	return anotar('logins_apps_log', origen, { usuario_id: usuarioId });
}

export function registrarLoginFallido(
	origen: Origen,
	motivo: MotivoFallo,
	usuarioId: string | null = null
) {
	return anotar('logins_fallidos_log', origen, { motivo, usuario_id: usuarioId });
}
