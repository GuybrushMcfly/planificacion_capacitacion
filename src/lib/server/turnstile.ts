import { TURNSTILE_SECRET_KEY } from '$app/env/private';

// Verificación "no soy un robot" del lado del servidor. Sin la clave secreta está apagada.
// Ante un error con Cloudflare se deniega.
export async function verificarTurnstile(token: unknown, ip: string | null): Promise<boolean> {
	if (!TURNSTILE_SECRET_KEY) return true;
	if (typeof token !== 'string' || token.length === 0 || token.length > 2048) return false;

	try {
		const datos = new URLSearchParams({ secret: TURNSTILE_SECRET_KEY, response: token });
		if (ip) datos.set('remoteip', ip);
		const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
			method: 'POST',
			body: datos,
			signal: AbortSignal.timeout(5000)
		});
		if (!res.ok) return false;
		const resultado = (await res.json()) as { success?: boolean };
		return resultado.success === true;
	} catch (e) {
		console.error('[turnstile]', e);
		return false;
	}
}
