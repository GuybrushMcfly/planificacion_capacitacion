// Lo que el estilo del mapa necesita y la librería no hace. Lo usan el editor y la presentación
import type { NodeObj } from 'mind-elixir';
import { ICONOS } from './iconos.ts';

// La librería dibuja los íconos como texto, el enlace con un emoji y no muestra las notas.
// Devuelve si cambió algo, porque entonces las cajas tienen otro tamaño.
export function decorar(lienzo: HTMLElement, plantillas: HTMLElement): boolean {
	let cambio = false;
	const poner = (donde: HTMLElement, clave: string) => {
		const dibujo = plantillas.querySelector(`[data-plantilla="${CSS.escape(clave)}"] svg`);
		if (!dibujo) return;
		donde.dataset.icono = clave;
		donde.replaceChildren(dibujo.cloneNode(true));
		cambio = true;
	};

	for (const span of lienzo.querySelectorAll<HTMLElement>(
		'.me-tpc .icons > span:not([data-icono])'
	)) {
		const clave = span.textContent ?? '';
		if (!Object.hasOwn(ICONOS, clave)) continue;
		span.title = ICONOS[clave as keyof typeof ICONOS].nombre;
		poner(span, clave);
	}
	for (const a of lienzo.querySelectorAll<HTMLAnchorElement>('a.hyper-link:not([data-icono])')) {
		if (!/^https?:/i.test(a.href)) a.removeAttribute('href');
		a.rel = 'noopener noreferrer';
		a.title = a.href;
		poner(a, 'enlace');
	}
	for (const caja of lienzo.querySelectorAll<HTMLElement & { nodeObj?: NodeObj }>('.me-tpc')) {
		const marca = caja.querySelector(':scope > .marca-nota');
		if (caja.nodeObj?.note && !marca) {
			const nueva = document.createElement('span');
			nueva.className = 'marca-nota';
			nueva.title = 'Tiene una nota';
			caja.insertBefore(nueva, caja.querySelector(':scope > .tags'));
			poner(nueva, 'nota');
		} else if (!caja.nodeObj?.note && marca) {
			marca.remove();
			cambio = true;
		}
	}
	return cambio;
}

// Pone en cada rama principal su color, para que el estilo pueda usarlo
export function pintar(lienzo: HTMLElement) {
	for (const caja of lienzo.querySelectorAll<HTMLElement>(
		'.me-main > .me-wrapper > .me-parent > .me-tpc'
	)) {
		caja.closest<HTMLElement>('.me-wrapper')?.style.setProperty('--rama', caja.style.borderColor);
	}
}
