import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import type { Cookies } from '@sveltejs/kit';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$app/env/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$app/env/private';

const sinCache: typeof fetch = (url, init) => fetch(url, { ...init, cache: 'no-store' });

// Actúa como la persona que ingresó (clave pública + sus cookies): respeta RLS
export function clienteUsuario(cookies: Cookies) {
	return createServerClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY, {
		cookies: {
			getAll: () => cookies.getAll(),
			setAll: (lista) => {
				for (const { name, value, options } of lista) {
					cookies.set(name, value, { ...options, path: '/' });
				}
			}
		},
		global: { fetch: sinCache }
	});
}

// Clave de servicio, sin cookies: si llevara las de la persona, los pedidos viajarían
// con su sesión y no como servicio.
export function clienteServicio() {
	return createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
		auth: { autoRefreshToken: false, persistSession: false },
		global: { fetch: sinCache }
	});
}
