import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { GESTIONAR_TABLEROS, MIS_TABLEROS, puede, VER_MAPAS } from '#lib/menu.ts';

export const load: PageServerLoad = ({ locals }) => {
	if (puede(locals.menu, VER_MAPAS)) redirect(303, '/mapas');
	if (puede(locals.menu, MIS_TABLEROS)) redirect(303, '/tableros/mis-tableros');
	if (puede(locals.menu, GESTIONAR_TABLEROS)) redirect(303, '/tableros');
};
