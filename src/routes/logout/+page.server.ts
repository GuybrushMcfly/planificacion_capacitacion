import type { Actions, PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { clienteServicio, clienteUsuario } from '#lib/server/supabase.ts';

// Solo se cierra sesión por POST
export const load: PageServerLoad = () => {
	redirect(303, '/');
};

export const actions: Actions = {
	default: async ({ cookies }) => {
		const sessionId = cookies.get('app_session_id');
		if (sessionId) {
			await clienteServicio().from('sesiones_activas').delete().eq('session_id', sessionId);
			await clienteUsuario(cookies).auth.signOut({ scope: 'local' });
		}
		cookies.delete('app_session_id', { path: '/' });
		redirect(303, '/login');
	}
};
