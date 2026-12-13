import { clienteServicio } from './supabase.ts';

// Límite de intentos compartido por todas las apps (tabla login_intentos, clave "cuil:<número>"):
// 5 intentos y bloqueo de 5 minutos. El intento se reserva en la base ANTES de probar la
// contraseña, así los pedidos simultáneos no pasan el límite.

export const BLOQUEO_SEGUNDOS = 5 * 60;

// Fila que devuelve la función login_reservar_intento
interface FilaReserva {
	permitido?: unknown;
	intentos_restantes?: unknown;
	segundos_bloqueo?: unknown;
}

export interface ReservaIntento {
	permitido: boolean;
	// Intentos que quedan si este falla; null si no se pudo consultar
	intentosRestantes: number | null;
	segundosBloqueo: number;
}

// Ante un error de la base deja intentar, igual que las otras apps
export async function reservarIntento(cuil: string): Promise<ReservaIntento> {
	const sinDato = { permitido: true, intentosRestantes: null, segundosBloqueo: 0 };
	try {
		const respuesta = await clienteServicio().rpc('login_reservar_intento', { p_cuil: cuil });
		const data = respuesta.data as FilaReserva[] | null;
		const error = respuesta.error;
		const fila = data?.[0];
		if (error || !fila) {
			if (error) console.error('LOGIN INTENTOS:', error.message);
			return sinDato;
		}
		return {
			permitido: fila.permitido === true,
			intentosRestantes:
				typeof fila.intentos_restantes === 'number' ? fila.intentos_restantes : null,
			segundosBloqueo: typeof fila.segundos_bloqueo === 'number' ? fila.segundos_bloqueo : 0
		};
	} catch (err) {
		console.error('LOGIN INTENTOS:', err instanceof Error ? err.message : err);
		return sinDato;
	}
}

export async function limpiarIntentos(cuil: string): Promise<void> {
	try {
		await clienteServicio().from('login_intentos').delete().eq('clave', `cuil:${cuil}`);
	} catch (err) {
		console.error('LOGIN INTENTOS:', err instanceof Error ? err.message : err);
	}
}

export function mensajeBloqueo(segundos: number): string {
	const minutos = Math.ceil(segundos / 60);
	return `Por seguridad, el acceso está bloqueado temporalmente. Intentá nuevamente en ${minutos} ${
		minutos === 1 ? 'minuto' : 'minutos'
	}.`;
}
