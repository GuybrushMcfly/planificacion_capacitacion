import { defineEnvVars } from '@sveltejs/kit/env';

// Si una variable falta queda vacía: la app compila igual y el login falla con un error interno.
const texto = (valor: string | undefined) => valor ?? '';

export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: { public: true, schema: texto },
	PUBLIC_SUPABASE_ANON_KEY: { public: true, schema: texto },
	SUPABASE_SERVICE_ROLE_KEY: { schema: texto },
	// "No soy un robot" (Cloudflare Turnstile). Sin las dos claves está apagado.
	PUBLIC_TURNSTILE_SITE_KEY: { public: true, schema: texto },
	TURNSTILE_SECRET_KEY: { schema: texto }
});
