import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { clienteUsuario } from '#lib/server/supabase.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Lo que necesita el navegador para entrar al canal en vivo del mapa. El token es el de la
// propia persona: qué puede recibir y mandar lo deciden las reglas de realtime.messages.
export const GET: RequestHandler = async ({ params, cookies, locals, setHeaders }) => {
	if (!locals.user || !UUID.test(params.id)) error(404, 'El mapa no existe');
	setHeaders({ 'cache-control': 'no-store' });
	const supabase = clienteUsuario(cookies);

	// La regla de la tabla devuelve la fila solo a quien es miembro
	const mapa = await supabase
		.from('planificacion_mapas')
		.select('modificado_en')
		.eq('id', params.id)
		.eq('archivado', false)
		.maybeSingle();
	const fila: { modificado_en: string } | null = mapa.data;
	if (!fila) error(404, 'El mapa no existe');

	const {
		data: { session }
	} = await supabase.auth.getSession();
	if (!session) error(401, 'Sesión vencida');

	return json({
		token: session.access_token,
		vence: session.expires_at ?? 0,
		usuarioId: locals.user.id,
		modificadoEn: fila.modificado_en
	});
};
