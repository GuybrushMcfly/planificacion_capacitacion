import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { AGREGAR_MAPA, puede } from '#lib/menu.ts';

// Acá no se escribe nada en la base: el mapa se crea recién al guardar
export const load: PageServerLoad = ({ locals }) => {
	if (!puede(locals.menu, AGREGAR_MAPA)) error(403, 'No podés crear mapas');
	return { raizId: crypto.randomUUID() };
};
