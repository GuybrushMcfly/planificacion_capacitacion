import { error } from '@sveltejs/kit';
import { APP_ID } from '#lib/app.ts';
import type { FilaMenu } from '#lib/menu.ts';
import type { clienteUsuario } from './supabase.ts';

// Acciones de la persona en esta app. Se filtra siempre por usuario y app: no se confía en
// que la vista filtre sola.
export async function leerMenu(
	supabase: ReturnType<typeof clienteUsuario>,
	usuarioId: string
): Promise<FilaMenu[]> {
	const respuesta = await supabase
		.from('v_menu_usuario')
		.select('modulo_id, modulo, accion_id, accion, nombre_menu, estado')
		.eq('usuario_id', usuarioId)
		.eq('app_id', APP_ID);
	if (respuesta.error) {
		console.error('v_menu_usuario:', respuesta.error.message);
		error(500, 'Error interno');
	}
	return respuesta.data ?? [];
}
