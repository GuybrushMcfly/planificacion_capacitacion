import { error } from '@sveltejs/kit';
import type { Cookies } from '@sveltejs/kit';
import { aFilas, tituloDe, type Nodo } from '#lib/mapas/arbol.ts';
import { claveTema } from '#lib/mapas/tema.ts';
import { clienteUsuario } from './supabase.ts';

// Todo se hace con la sesión de la persona: deciden las reglas y las funciones de la base

export interface DatosMapa {
	nodeData: Nodo;
	arrows?: unknown[];
	summaries?: unknown[];
}

interface Guardado {
	mapa_id: string;
	modificado_en: string;
}

// Los mensajes propios llevan el prefijo "PLANIFICACION: "; el resto no se muestra
export function fallar(mensaje: string): never {
	const propio = mensaje.startsWith('PLANIFICACION: ');
	if (!propio) console.error('mapas:', mensaje);
	error(propio ? 409 : 500, propio ? mensaje.slice(15) : 'Error interno');
}

export async function guardarMapa(
	cookies: Cookies,
	mapaId: string | null,
	datos: DatosMapa,
	modificadoEn: string | null,
	tema?: string,
	titulo?: unknown
): Promise<Guardado> {
	const nombre = typeof titulo === 'string' ? titulo.trim().slice(0, 200) : '';
	const respuesta = await clienteUsuario(cookies).rpc('planificacion_mapas_guardar', {
		p_mapa_id: mapaId,
		p_titulo: nombre || tituloDe(datos.nodeData),
		p_nodos: aFilas(datos.nodeData),
		p_flechas: datos.arrows ?? [],
		p_resumenes: datos.summaries ?? [],
		p_modificado_en: modificadoEn,
		p_tema: claveTema(tema)
	});
	if (respuesta.error) fallar(respuesta.error.message);
	const fila = (respuesta.data as Guardado[] | null)?.[0];
	if (!fila) fallar('sin respuesta al guardar');
	return fila;
}
