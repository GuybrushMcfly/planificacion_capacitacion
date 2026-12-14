<!-- Recorre una copia del mapa acercando la cámara: entero, tema por tema y entero otra vez.
     Es una copia para poder abrir todas las ramas sin tocar el mapa que se está editando -->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { ChevronLeft, ChevronRight, Minus, Plus, X } from '@lucide/svelte';
	import MindElixir, { type MindElixirData } from 'mind-elixir';
	import type { Nodo } from './arbol.ts';
	import { decorar, pintar } from './decorar.ts';
	import { negrita } from './markdown.ts';
	import { TEMAS, type ClaveTema } from './tema.ts';

	interface Props {
		datos: MindElixirData;
		tema: ClaveTema;
		// Los dibujos de los íconos, que tiene el editor
		plantillas: HTMLElement;
		alCerrar: () => void;
	}

	let { datos, tema, plantillas, alCerrar }: Props = $props();

	const MARGEN = 80;
	// Para que una rama de una sola caja no llene la pantalla
	const ACERCAMIENTO_MAXIMO = 4;

	let pantalla: HTMLDivElement;
	let lienzo: HTMLDivElement;
	let paso = $state(0);
	let total = $state(1);
	// Zoom puesto a mano sobre el de la vista; al cambiar de vista se vuelve a 1
	let ajuste = 1;

	// Posición de cada vista, medida sin ampliar
	interface Vista {
		x: number;
		y: number;
		ancho: number;
		alto: number;
		// El tema y sus hijos: el resto se atenúa. En el mapa entero no hay
		cajas?: Element[];
	}
	let vistas: Vista[] = [];
	let origen = { x: 0, y: 0 };
	let plano: HTMLElement | undefined;

	function medir() {
		if (!plano) return;
		plano.style.transition = 'none';
		plano.style.transformOrigin = '0 0';
		plano.style.transform = 'none';
		const base = plano.getBoundingClientRect();
		const marco = lienzo.getBoundingClientRect();
		origen = { x: base.left - marco.left, y: base.top - marco.top };

		// El rectángulo que contiene a todos los elementos
		const vista = (elementos: Element[]): Vista => {
			const r = elementos.map((e) => e.getBoundingClientRect());
			const izquierda = Math.min(...r.map((c) => c.left));
			const arriba = Math.min(...r.map((c) => c.top));
			return {
				x: izquierda - base.left,
				y: arriba - base.top,
				ancho: Math.max(...r.map((c) => c.right)) - izquierda,
				alto: Math.max(...r.map((c) => c.bottom)) - arriba
			};
		};

		// Cada tema con sus hijos directos, y después lo mismo con cada hijo
		const temas: Vista[] = [];
		const recorrer = (rama: Element) => {
			const cajaDe = (w: Element) => w.querySelector(':scope > .me-parent > .me-tpc');
			const hijas = [...rama.querySelectorAll(':scope > .me-children > .me-wrapper')];
			const cajas = [cajaDe(rama), ...hijas.map(cajaDe)].filter((e) => e !== null);
			if (cajas.length) temas.push({ ...vista(cajas), cajas });
			hijas.forEach(recorrer);
		};
		// Primero las ramas de la derecha y después las de la izquierda, de arriba hacia abajo
		for (const lado of ['rhs', 'lhs']) {
			lienzo.querySelectorAll(`.me-main.${lado} > .me-wrapper`).forEach(recorrer);
		}

		const todo = lienzo.querySelector('.me-nodes');
		if (!todo) return;
		const entero = vista([todo]);
		vistas = [entero, ...temas, ...(temas.length ? [entero] : [])];
		total = vistas.length;
	}

	function enfocar(animado: boolean) {
		const vista = vistas[paso];
		if (!plano || !vista) return;
		for (const caja of lienzo.querySelectorAll('.me-tpc')) {
			caja.classList.toggle('fuera', !!vista.cajas && !vista.cajas.includes(caja));
		}
		const { width, height } = lienzo.getBoundingClientRect();
		const escala =
			ajuste *
			Math.min(
				(width - MARGEN * 2) / vista.ancho,
				(height - MARGEN * 2) / vista.alto,
				ACERCAMIENTO_MAXIMO
			);
		const x = width / 2 - origen.x - escala * (vista.x + vista.ancho / 2);
		const y = height / 2 - origen.y - escala * (vista.y + vista.alto / 2);
		const quieto = !animado || matchMedia('(prefers-reduced-motion: reduce)').matches;
		plano.style.transition = quieto ? 'none' : 'transform 0.7s ease-in-out';
		plano.style.transform = `translate(${x}px, ${y}px) scale(${escala})`;
	}

	function ir(a: number) {
		const nuevo = Math.max(0, Math.min(total - 1, a));
		if (nuevo === paso) return;
		paso = nuevo;
		ajuste = 1;
		enfocar(true);
	}

	function acercar(veces: number) {
		ajuste = Math.max(0.3, Math.min(4, ajuste * veces));
		enfocar(true);
	}

	function acomodar() {
		medir();
		enfocar(false);
	}

	function alTeclear(e: KeyboardEvent) {
		if (e.key === 'Escape') alCerrar();
		else if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) ir(paso + 1);
		else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) ir(paso - 1);
		else if (e.key === '+' || e.key === '=') acercar(1.25);
		else if (e.key === '-') acercar(0.8);
		else if (e.key === 'Home') ir(0);
		else if (e.key === 'End') ir(total - 1);
		else return;
		e.preventDefault();
		e.stopPropagation();
	}

	const abrir = (nodo: Nodo) => {
		nodo.expanded = true;
		nodo.children?.forEach(abrir);
	};

	onMount(() => {
		const copia = untrack(() => structuredClone(datos));
		abrir(copia.nodeData as Nodo);
		// Los datos traen el tema sin la forma de las ramas (son funciones) y tendría prioridad
		delete copia.theme;
		const mapa = new MindElixir({
			el: lienzo,
			direction: MindElixir.SIDE,
			theme: TEMAS[untrack(() => tema)].tema,
			markdown: negrita,
			editable: false,
			contextMenu: false,
			toolBar: false,
			keypress: false
		});
		let cerrado = false;
		void mapa.init(copia);
		pintar(lienzo);
		decorar(lienzo, plantillas);
		void document.fonts.ready.then(() => {
			if (cerrado) return;
			mapa.linkDiv();
			plano = lienzo.querySelector<HTMLElement>('.map-canvas') ?? undefined;
			acomodar();
		});

		pantalla.focus();
		// Si el navegador no deja, queda igual a ventana completa
		void pantalla.requestFullscreen?.().catch(() => {});
		// Con Escape el navegador sale de pantalla completa sin avisar la tecla
		const alCambiarPantalla = () => !document.fullscreenElement && alCerrar();
		document.addEventListener('fullscreenchange', alCambiarPantalla);

		return () => {
			cerrado = true;
			document.removeEventListener('fullscreenchange', alCambiarPantalla);
			if (document.fullscreenElement) void document.exitFullscreen();
			mapa.destroy();
		};
	});

	const BOTON = 'rounded-full p-2 hover:bg-white/15 disabled:opacity-40';
</script>

<svelte:window onresize={acomodar} />

<div
	bind:this={pantalla}
	class="fixed inset-0 z-100 bg-white outline-none"
	role="dialog"
	aria-modal="true"
	aria-label="Presentación del mapa"
	tabindex="-1"
	onkeydown={alTeclear}
	onwheel={(e) => acercar(e.deltaY < 0 ? 1.1 : 0.9)}
>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (se avanza con las flechas) -->
	<div class="h-full cursor-pointer" data-tema={tema} onclick={() => ir(paso + 1)}>
		<!-- Sin eventos: la librería no tiene que mover el mapa -->
		<div bind:this={lienzo} class="lienzo pointer-events-none h-full"></div>
	</div>
	<div
		class="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#1f4f66] px-2 py-1 text-white shadow-lg"
	>
		<button
			type="button"
			class={BOTON}
			disabled={paso === 0}
			onclick={() => ir(paso - 1)}
			aria-label="Anterior"
		>
			<ChevronLeft class="h-5 w-5" />
		</button>
		<span class="min-w-14 text-center text-sm">{paso + 1} / {total}</span>
		<button
			type="button"
			class={BOTON}
			disabled={paso === total - 1}
			onclick={() => ir(paso + 1)}
			aria-label="Siguiente"
		>
			<ChevronRight class="h-5 w-5" />
		</button>
		<button type="button" class={BOTON} onclick={() => acercar(0.8)} aria-label="Alejar">
			<Minus class="h-5 w-5" />
		</button>
		<button type="button" class={BOTON} onclick={() => acercar(1.25)} aria-label="Acercar">
			<Plus class="h-5 w-5" />
		</button>
		<button type="button" class={BOTON} onclick={alCerrar} aria-label="Salir de la presentación">
			<X class="h-5 w-5" />
		</button>
	</div>
</div>

<style>
	/* En una presentación no hay qué abrir ni cerrar */
	.lienzo :global(.me-epd) {
		display: none;
	}
	.lienzo :global(.me-tpc) {
		transition: opacity 0.5s;
	}
	.lienzo :global(.me-tpc.fuera) {
		opacity: 0.2;
	}
</style>
