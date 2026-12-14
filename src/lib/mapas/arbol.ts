// Conversión entre las filas de planificacion_mapas_nodos y el árbol de mind-elixir.
// Solo se copian los campos de esta lista: nada de HTML propio ni datos que no se guardan.

export interface FilaNodo {
	id: string;
	padre_id: string | null;
	texto: string;
	orden: number;
	lado: 0 | 1 | null;
	plegado: boolean;
	estilo: Record<string, string> | null;
	color_rama: string | null;
	iconos: string[] | null;
	etiquetas: string[] | null;
	enlace: string | null;
	nota: string | null;
}

export interface Nodo {
	id: string;
	topic: string;
	children?: Nodo[];
	expanded?: boolean;
	direction?: 0 | 1;
	style?: Record<string, string>;
	branchColor?: string;
	icons?: string[];
	tags?: (string | { text: string })[];
	hyperLink?: string;
	note?: string;
}

const ESTILOS = ['color', 'background', 'border', 'fontSize', 'fontWeight', 'textDecoration'];

function estiloPermitido(estilo: Record<string, string> | null | undefined) {
	const pares = Object.entries(estilo ?? {}).filter(
		([clave, valor]) =>
			ESTILOS.includes(clave) && typeof valor === 'string' && valor !== '' && !/url\(/i.test(valor)
	);
	return pares.length ? Object.fromEntries(pares) : null;
}

export const enlaceValido = (enlace: string | null | undefined) =>
	enlace && /^https?:\/\//i.test(enlace) ? enlace : null;

export function aFilas(raiz: Nodo): FilaNodo[] {
	const filas: FilaNodo[] = [];
	const recorrer = (nodo: Nodo, padre: string | null, orden: number) => {
		filas.push({
			id: nodo.id,
			padre_id: padre,
			texto: nodo.topic,
			orden,
			lado: nodo.direction ?? null,
			plegado: nodo.expanded === false,
			estilo: estiloPermitido(nodo.style),
			color_rama: nodo.branchColor ?? null,
			iconos: nodo.icons?.length ? nodo.icons : null,
			etiquetas: nodo.tags?.length
				? nodo.tags.map((t) => (typeof t === 'string' ? t : t.text))
				: null,
			enlace: enlaceValido(nodo.hyperLink),
			nota: nodo.note ?? null
		});
		nodo.children?.forEach((hijo, i) => recorrer(hijo, nodo.id, i));
	};
	recorrer(raiz, null, 0);
	return filas;
}

export function aArbol(filas: FilaNodo[]): Nodo | null {
	const nodos = new Map<string, Nodo>();
	const ordenadas = [...filas].sort((a, b) => a.orden - b.orden);
	for (const f of ordenadas) {
		const nodo: Nodo = { id: f.id, topic: f.texto, expanded: !f.plegado };
		if (f.lado !== null) nodo.direction = f.lado;
		const estilo = estiloPermitido(f.estilo);
		if (estilo) nodo.style = estilo;
		if (f.color_rama) nodo.branchColor = f.color_rama;
		if (f.iconos) nodo.icons = f.iconos;
		if (f.etiquetas) nodo.tags = f.etiquetas;
		const enlace = enlaceValido(f.enlace);
		if (enlace) nodo.hyperLink = enlace;
		if (f.nota) nodo.note = f.nota;
		nodos.set(f.id, nodo);
	}

	let raiz: Nodo | null = null;
	for (const f of ordenadas) {
		const nodo = nodos.get(f.id)!;
		if (f.padre_id === null) raiz = nodo;
		else {
			const padre = nodos.get(f.padre_id);
			if (padre) (padre.children ??= []).push(nodo);
		}
	}
	return raiz;
}

// El título del mapa es el texto de la caja del centro, sin las marcas de negrita
export function tituloDe(raiz: Nodo): string {
	const limpio = raiz.topic.replaceAll('**', '').replace(/\s+/g, ' ').trim();
	return limpio.slice(0, 200) || 'Mapa sin título';
}
