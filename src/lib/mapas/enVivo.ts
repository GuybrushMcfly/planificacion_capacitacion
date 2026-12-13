// Canal privado de un mapa: quién más lo tiene abierto y cuándo alguien lo guarda.
// Los mensajes son solo señales: el contenido siempre se vuelve a leer de la base.
import {
	createClient,
	REALTIME_SUBSCRIBE_STATES,
	type RealtimeChannel,
	type SupabaseClient
} from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$app/env/public';

interface Acceso {
	token: string;
	vence: number;
	usuarioId: string;
	modificadoEn: string;
}

interface Avisos {
	// Identificadores de las otras personas que tienen el mapa abierto
	alCambiarPresentes: (ids: string[]) => void;
	// usuarioId vacío: se detectó al reconectar y no se sabe quién fue
	alGuardado: (modificadoEn: string, usuarioId: string) => void;
}

export function conectarMapa(mapaId: string, avisos: Avisos) {
	let cliente: SupabaseClient | undefined;
	let canal: RealtimeChannel | undefined;
	let acceso: Acceso | undefined;
	let cerrado = false;

	async function pedirAcceso(): Promise<Acceso> {
		const res = await fetch(`/api/mapas/${mapaId}/canal`);
		if (!res.ok) throw new Error('sin acceso');
		acceso = (await res.json()) as Acceso;
		return acceso;
	}

	// La librería pide el token seguido: solo se renueva cuando está por vencer
	async function token() {
		if (acceso && acceso.vence - Date.now() / 1000 > 60) return acceso.token;
		return (await pedirAcceso()).token;
	}

	async function abrir() {
		const { usuarioId } = await pedirAcceso();
		if (cerrado) return;
		cliente = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY, { accessToken: token });
		await cliente.realtime.setAuth();
		const nuevo = cliente.channel(`planificacion_mapa:${mapaId}`, {
			config: { private: true, presence: { key: usuarioId } }
		});
		canal = nuevo;
		nuevo
			.on('presence', { event: 'sync' }, () => {
				avisos.alCambiarPresentes(
					Object.keys(nuevo.presenceState()).filter((id) => id !== usuarioId)
				);
			})
			.on('broadcast', { event: 'guardado' }, ({ payload }) => {
				const { modificadoEn, de } = payload as { modificadoEn?: unknown; de?: unknown };
				if (typeof modificadoEn === 'string') {
					avisos.alGuardado(modificadoEn, typeof de === 'string' ? de : '');
				}
			})
			.subscribe((estado) => {
				if (estado !== REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) return;
				void nuevo.track({});
				// Por si alguien guardó antes de entrar o mientras se cortó la conexión
				void pedirAcceso()
					.then((a) => avisos.alGuardado(a.modificadoEn, ''))
					.catch(() => {});
			});
	}

	// Sin canal el mapa funciona igual: la base sigue rechazando un guardado atrasado
	void abrir().catch((e) => console.warn('Sin conexión en vivo:', e));

	return {
		avisarGuardado(modificadoEn: string) {
			void canal?.send({
				type: 'broadcast',
				event: 'guardado',
				payload: { modificadoEn, de: acceso?.usuarioId }
			});
		},
		cerrar() {
			cerrado = true;
			if (canal) void cliente?.removeChannel(canal);
			void cliente?.realtime.disconnect();
		}
	};
}
