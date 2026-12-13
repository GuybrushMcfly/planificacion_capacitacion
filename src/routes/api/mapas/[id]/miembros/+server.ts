import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';
import { fallar } from '#lib/server/mapas.ts';
import { clienteUsuario } from '#lib/server/supabase.ts';

// Quién puede ver y cambiar los accesos lo deciden las funciones de la base

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function idValido(valor: unknown): string {
	if (typeof valor !== 'string' || !UUID.test(valor)) error(400, 'Datos incompletos');
	return valor;
}

interface Miembro {
	usuario_id: string;
	nombre: string;
	rol: 'dueno' | 'editor' | 'lector';
}

export const GET: RequestHandler = async ({ params, cookies, locals }) => {
	const p_mapa_id = idValido(params.id);
	const supabase = clienteUsuario(cookies);

	const lista = await supabase.rpc('planificacion_mapas_listar_miembros', { p_mapa_id });
	if (lista.error) fallar(lista.error.message);
	const miembros = ((lista.data ?? []) as Miembro[]).map((m) => ({
		...m,
		yo: m.usuario_id === locals.user?.id
	}));

	// La lista de personas para agregar solo la puede pedir quien creó el mapa
	let personas: { usuario_id: string; nombre: string }[] = [];
	if (miembros.some((m) => m.yo && m.rol === 'dueno')) {
		const usuarios = await supabase.rpc('planificacion_mapas_listar_usuarios', { p_mapa_id });
		if (usuarios.error) fallar(usuarios.error.message);
		personas = (usuarios.data ?? []) as typeof personas;
	}

	return json({ miembros, personas });
};

export const PUT: RequestHandler = async ({ params, request, cookies }) => {
	const cuerpo = (await request.json().catch(() => null)) as {
		usuarioId?: unknown;
		rol?: unknown;
	} | null;
	if (cuerpo?.rol !== 'editor' && cuerpo?.rol !== 'lector') error(400, 'Datos incompletos');

	const { error: fallo } = await clienteUsuario(cookies).rpc(
		'planificacion_mapas_guardar_miembro',
		{ p_mapa_id: idValido(params.id), p_usuario_id: idValido(cuerpo.usuarioId), p_rol: cuerpo.rol }
	);
	if (fallo) fallar(fallo.message);
	return json({});
};

export const DELETE: RequestHandler = async ({ params, request, cookies }) => {
	const cuerpo = (await request.json().catch(() => null)) as { usuarioId?: unknown } | null;
	const { error: fallo } = await clienteUsuario(cookies).rpc(
		'planificacion_mapas_eliminar_miembro',
		{ p_mapa_id: idValido(params.id), p_usuario_id: idValido(cuerpo?.usuarioId) }
	);
	if (fallo) fallar(fallo.message);
	return json({});
};
