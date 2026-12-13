<script lang="ts">
	import 'mind-elixir/style.css';
	import 'mind-elixir/outliner/style.css';
	import './tema.css';
	import { onMount, tick, untrack, type Snippet } from 'svelte';
	import { beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		ArrowLeft,
		ChevronsDownUp,
		ChevronsUpDown,
		Link,
		ListTree,
		Network,
		Palette,
		Save,
		StickyNote
	} from '@lucide/svelte';
	import MindElixir, { type MindElixirData, type NodeObj } from 'mind-elixir';
	import { es } from 'mind-elixir/i18n';
	import { Outliner } from 'mind-elixir/outliner';
	import { tituloDe, type Nodo } from './arbol.ts';
	import { ICONOS } from './iconos.ts';
	import DialogoSalirSinGuardar from '#lib/ui/DialogoSalirSinGuardar.svelte';
	import PanelCaja from './PanelCaja.svelte';
	import { negrita } from './markdown.ts';
	import { TEMAS, claveTema, type ClaveTema } from './tema.ts';

	interface Props {
		datos: unknown;
		// Recibe el mapa completo; si falla, lanza un error con el mensaje a mostrar
		alGuardar: (datos: unknown, tema: ClaveTema, titulo: string) => Promise<void>;
		tituloInicial?: string;
		temaInicial?: string;
		aviso?: string;
		soloLectura?: boolean;
		acciones?: Snippet;
		// Hay cambios sin guardar
		pendiente?: boolean;
		// El mapa todavía no se guardó nunca: salir pregunta aunque no se haya tocado nada
		sinCrear?: boolean;
	}

	let {
		datos,
		alGuardar,
		tituloInicial = '',
		temaInicial,
		aviso = '',
		soloLectura = false,
		acciones,
		pendiente = $bindable(false),
		sinCrear = false
	}: Props = $props();

	let lienzo: HTMLDivElement;
	let plantillas: HTMLDivElement;
	let cajaEsquema = $state<HTMLDivElement>();
	let esquema: Outliner | undefined;
	let enEsquema = $state(false);
	// Copia de la caja elegida: los objetos de la librería no avisan cuando cambian
	let elegida = $state.raw<Nodo | null>(null);
	// El nombre del mapa sigue al texto del centro hasta que se le pone uno distinto
	let centro = $state(untrack(() => tituloDe((datos as { nodeData: Nodo }).nodeData)));
	let nombrePropio = $state(untrack(() => (tituloInicial === centro ? '' : tituloInicial)));
	const nombre = $derived(nombrePropio || centro);
	let mapa: InstanceType<typeof MindElixir> | undefined;
	let guardando = $state(false);
	let mensaje = $state('');
	let tema = $state(untrack(() => claveTema(temaInicial)));

	// La librería dibuja los íconos como texto, el enlace con un emoji y no muestra las notas.
	// Devuelve si cambió algo, porque entonces las cajas tienen otro tamaño.
	function decorar(): boolean {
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
	function pintar() {
		for (const caja of lienzo.querySelectorAll<HTMLElement>(
			'.me-main > .me-wrapper > .me-parent > .me-tpc'
		)) {
			caja.closest<HTMLElement>('.me-wrapper')?.style.setProperty('--rama', caja.style.borderColor);
		}
	}

	function alDibujar() {
		pintar();
		// Redibuja las ramas; en la segunda pasada ya no queda nada para cambiar
		if (decorar()) mapa?.linkDiv();
	}

	function leerSeleccion() {
		const actuales = mapa?.currentNodes;
		if (actuales?.length !== 1) {
			elegida = null;
			return;
		}
		const n = actuales[0].nodeObj;
		elegida = {
			id: n.id,
			topic: n.topic,
			style: { ...(n.style as Record<string, string> | undefined) },
			icons: [...(n.icons ?? [])],
			tags: [...(n.tags ?? [])],
			note: n.note,
			hyperLink: n.hyperLink
		};
	}

	// La librería avisa antes de terminar de actualizar la selección
	const seleccionCambiada = () => queueMicrotask(leerSeleccion);

	function cambiarCaja(id: string, cambios: Partial<Nodo>) {
		if (soloLectura || !mapa) return;
		const caja = mapa.findEle(id);
		if (caja) void mapa.reshapeNode(caja, cambios);
	}

	// Lo escrito en un campo se aplica al salir de él
	function confirmarCampo() {
		const activo = document.activeElement;
		if (activo instanceof HTMLElement && activo !== document.body) activo.blur();
	}

	// Al tocar el mapa solo se sale de los campos del panel y del nombre: quitarle el foco
	// al mapa rompe el doble clic para editar una caja
	function confirmarPanel() {
		if (document.activeElement?.closest('[data-panel]')) confirmarCampo();
	}

	function cambiarNombre(campo: HTMLInputElement) {
		const escrito = campo.value.trim();
		nombrePropio = escrito === centro ? '' : escrito;
		campo.value = nombrePropio || centro;
		pendiente = true;
		mensaje = '';
	}

	function abrirTodo(abrir: boolean) {
		if (!mapa) return;
		if (abrir) {
			mapa.expandNodeAll(mapa.findEle(mapa.nodeData.id), true);
		} else {
			// El centro queda abierto: se cierran las ramas principales y todo lo que cuelga
			for (const rama of mapa.nodeData.children ?? []) {
				mapa.expandNodeAll(mapa.findEle(rama.id), false);
			}
		}
		elegida = null;
	}

	async function alternarEsquema() {
		if (!mapa) return;
		confirmarCampo();
		if (enEsquema) {
			esquema?.destroy();
			esquema = undefined;
			enEsquema = false;
			if (mapa.isFocusMode) mapa.cancelFocus();
			mapa.linkDiv();
			return;
		}
		mapa.clearSelection();
		elegida = null;
		enEsquema = true;
		await tick();
		if (!cajaEsquema) return;
		esquema = new Outliner({
			el: cajaEsquema,
			mei: mapa,
			readonly: soloLectura,
			markdown: negrita,
			i18n: {
				menuTitle: 'Opciones',
				outdent: 'Reducir sangría',
				indent: 'Aumentar sangría',
				delete: 'Eliminar',
				untitled: 'Sin título',
				zoomInAndDrag: 'Clic para entrar, arrastrá para mover'
			}
		});
	}

	async function cambiarTema() {
		// Primero se aplica el estilo del tema (cambia el tamaño de las cajas); recién después se dibuja
		await tick();
		if (!mapa) return;
		const elegido = TEMAS[tema].tema;
		mapa.generateMainBranch = elegido.generateMainBranch;
		mapa.generateSubBranch = elegido.generateSubBranch;
		mapa.changeTheme(elegido);
		pintar();
		mapa.linkDiv();
		pendiente = true;
		mensaje = '';
	}

	async function guardar() {
		if (!mapa || guardando || soloLectura) return;
		confirmarCampo();
		guardando = true;
		mensaje = '';
		pendiente = false;
		try {
			await alGuardar(mapa.getData(), tema, nombrePropio || tituloDe(mapa.getData().nodeData));
			mensaje = 'Guardado';
		} catch (e) {
			pendiente = true;
			mensaje = e instanceof Error && e.message ? e.message : 'No se pudo guardar';
		} finally {
			guardando = false;
		}
	}

	function atajo(e: KeyboardEvent) {
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
			e.preventDefault();
			void guardar();
		}
	}

	// Navegación frenada mientras se pregunta si salir
	let salida = $state.raw<(() => void) | null>(null);
	let dejarSalir = false;

	beforeNavigate((navegacion) => {
		confirmarCampo();
		if (!(pendiente || sinCrear) || dejarSalir) return;
		navegacion.cancel();
		// Al cerrar o recargar, el navegador muestra su propio aviso
		const { to, willUnload } = navegacion;
		if (willUnload || !to) return;
		salida = () => {
			dejarSalir = true;
			// Con "atrás" y "adelante" se repite el movimiento en el historial
			if (navegacion.type === 'popstate' && navegacion.delta) history.go(navegacion.delta);
			// La dirección es la que la navegación frenada ya había resuelto
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			else void goto(to.url);
		};
	});

	onMount(() => {
		mapa = new MindElixir({
			el: lienzo,
			direction: MindElixir.SIDE,
			theme: TEMAS[tema].tema,
			markdown: negrita,
			newTopicName: 'Nuevo tema',
			editable: !soloLectura,
			allowUndo: true,
			contextMenu: soloLectura ? false : { locale: es }
		});
		const inicial = untrack(() => structuredClone($state.snapshot(datos)));
		mapa.bus.addListener('linkDiv', alDibujar);
		void mapa.init(inicial as MindElixirData);
		alDibujar();
		// Si la fuente termina de cargar después, las cajas cambian de ancho y hay que redibujar
		void document.fonts.ready.then(() => mapa?.linkDiv());
		mapa.bus.addListener('operation', () => {
			seleccionCambiada();
			if (mapa) centro = tituloDe(mapa.getData().nodeData);
			// Abrir y cerrar ramas también es una operación, y en solo lectura no hay qué guardar
			if (soloLectura) return;
			pendiente = true;
			mensaje = '';
		});
		mapa.bus.addListener('selectNewNode', seleccionCambiada);
		mapa.bus.addListener('selectNodes', seleccionCambiada);
		mapa.bus.addListener('unselectNodes', seleccionCambiada);
		return () => {
			esquema?.destroy();
			mapa?.destroy();
		};
	});
</script>

<svelte:window onkeydown={atajo} />

<div class="flex h-full flex-col">
	<header class="flex flex-wrap items-center gap-3 border-b border-slate-200 p-3">
		<a class="flex items-center gap-2 text-sm text-slate-600" href={resolve('/mapas')}>
			<ArrowLeft class="h-4 w-4" /> Volver
		</a>
		{#if soloLectura}
			<span class="max-w-xs truncate font-semibold text-slate-800">{nombre}</span>
		{:else}
			<input
				class="w-64 rounded-lg border border-transparent px-2 py-1 font-semibold text-slate-800 hover:border-slate-300 focus:border-slate-300"
				aria-label="Nombre del mapa"
				title="Nombre del mapa"
				maxlength="200"
				data-panel
				value={nombre}
				onchange={(e) => cambiarNombre(e.currentTarget)}
				onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
			/>
		{/if}
		<span class="text-sm text-slate-400">{aviso}</span>
		<span class="flex-1 text-right text-sm whitespace-nowrap text-slate-500" aria-live="polite">
			{mensaje || (pendiente ? 'Hay cambios sin guardar' : '')}
		</span>
		{#snippet accion(texto: string, Icono: typeof Network, alHacer: () => void)}
			<button
				type="button"
				onclick={alHacer}
				title={texto}
				aria-label={texto}
				class="rounded-lg border border-slate-300 p-1.5 text-slate-600"
			>
				<Icono class="h-4 w-4" />
			</button>
		{/snippet}
		{@render acciones?.()}
		{@render accion('Abrir todo', ChevronsUpDown, () => abrirTodo(true))}
		{@render accion('Cerrar todo', ChevronsDownUp, () => abrirTodo(false))}
		{@render accion(
			enEsquema ? 'Ver como mapa' : 'Ver como esquema',
			enEsquema ? Network : ListTree,
			() => void alternarEsquema()
		)}
		{#if !soloLectura}
			<label class="flex items-center gap-2 text-sm text-slate-600">
				<Palette class="h-4 w-4" /> Tema
				<select
					class="rounded-lg border border-slate-300 bg-white px-2 py-1"
					bind:value={tema}
					onchange={cambiarTema}
				>
					{#each Object.entries(TEMAS) as [clave, t] (clave)}
						<option value={clave}>{t.nombre}</option>
					{/each}
				</select>
			</label>
			<button
				type="button"
				onclick={guardar}
				disabled={guardando}
				class="flex items-center gap-2 rounded-lg bg-[#3b556e] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
			>
				<Save class="h-4 w-4" />
				{guardando ? 'Guardando...' : 'Guardar'}
			</button>
		{/if}
	</header>
	<div class="relative min-h-0 flex-1" data-tema={tema}>
		<!-- Al tocar el mapa se sale primero del campo del panel, para no perder lo escrito -->
		<div bind:this={lienzo} class="h-full" onpointerdowncapture={confirmarPanel}></div>
		<!-- El esquema tapa el mapa sin ocultarlo: la librería necesita medir las cajas -->
		{#if enEsquema}
			<div bind:this={cajaEsquema} class="absolute inset-0 z-20 overflow-auto bg-white pl-10"></div>
		{:else if elegida}
			{#key elegida.id}
				<PanelCaja caja={elegida} {soloLectura} alCambiar={cambiarCaja} />
			{/key}
		{/if}
	</div>
</div>

<DialogoSalirSinGuardar
	abierto={salida !== null}
	descripcion={sinCrear ? 'Este mapa todavía no se guardó. Si salís, no se crea.' : undefined}
	alCancelar={() => (salida = null)}
	alConfirmar={() => {
		salida?.();
		salida = null;
	}}
/>

<div bind:this={plantillas} hidden>
	{#each Object.entries(ICONOS) as [clave, { icono: Icono }] (clave)}
		<span data-plantilla={clave}><Icono /></span>
	{/each}
	<span data-plantilla="nota"><StickyNote /></span>
	<span data-plantilla="enlace"><Link /></span>
</div>
