import type { PageServerLoad } from './$types';

// Sin datos: existe para que entrar acá pase por el control de acceso del servidor
export const load: PageServerLoad = () => ({});
