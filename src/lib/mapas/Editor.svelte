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
		PanelRight,
		Presentation,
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
	import { decorar, pintar } from './decorar.ts';
	import { negrita } from './markdown.ts';
	import Presentacion from './Presentacion.svelte';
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
	let plantillas = $state<HTMLDivElement>();
	let cajaEsquema = $state<HTMLDivElement>();
	let esquema: Outliner | undefined;
	let enEsquema = $state(false);
	// Copia de la caja elegida: los objetos de la librería no avisan cuando cambian
	let elegida = $state.raw<Nodo | null>(null);
	// No se abre solo al elegir una caja: la tapaba y el doble clic caía en el panel
	let conPanel = $state(false);
	// Copia del mapa que se está presentando
	let presentando = $state.raw<MindElixirData | null>(null);
	// El nombre del mapa sigue al texto del centro hasta que se le pone uno distinto
	let centro = $state(untrack(() => tituloDe((datos as { nodeData: Nodo }).nodeData)));
	let nombrePropio = $state(untrack(() => (tituloInicial === centro ? '' : tituloInicial)));
	const nombre = $derived(nombrePropio || centro);
	let mapa: InstanceType<typeof MindElixir> | undefined;
	let guardando = $state(false);
	let mensaje = $state('');
	let tema = $state(untrack(() => claveTema(temaInicial)));

	// La librería colorea cada rama según su posición y, al agregar otra, cambian todas. Se le deja a
	// cada una el color con el que apareció; a una nueva le toca el menos usado.
	function fijarColores(): boolean {
		// En el orden de dibujo: así lo ya guardado sin color se sigue viendo igual
		const ramas = [
			...lienzo.querySelectorAll<HTMLElement & { nodeObj: NodeObj }>(
				'.me-main > .me-wrapper > .me-parent > .me-tpc'
			)
		].map((caja) => caja.nodeObj);
		const paleta = mapa?.theme.palette ?? [];
		const usos = paleta.map((color) => ramas.filter((r) => r.branchColor === color).length);
		const sinColor = ramas.filter((r) => !r.branchColor);
		for (const rama of sinColor) {
			const i = usos.indexOf(Math.min(...usos));
			rama.branchColor = paleta[i];
			usos[i] += 1;
		}
		return sinColor.length > 0 && paleta.length > 0;
	}

	function alDibujar() {
		// Al redibujar vuelve a pasar por acá, ya sin colores para poner
		if (fijarColores()) {
			mapa?.linkDiv();
			return;
		}
		pintar(lienzo);
		// Redibuja las ramas; en la segunda pasada ya no queda nada para cambiar
		if (plantillas && decorar(lienzo, plantillas)) mapa?.linkDiv();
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
			hyperLink: n.hyperLink,
			// Solo las ramas que salen del centro tienen color propio
			branchColor: n.parent && !n.parent.parent ? n.branchColor : undefined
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

	// La librería solo cuenta dos clics a menos de 300 ms; el navegador respeta la velocidad
	// configurada en el sistema
	function editarCaja(e: MouseEvent) {
		if (soloLectura || !mapa || !(e.target instanceof Element)) return;
		const caja = e.target.closest('.me-tpc');
		// Con un doble clic rápido la librería ya abrió el campo
		if (!caja || lienzo.querySelector('#input-box')) return;
		void mapa.beginEdit(caja as Parameters<typeof mapa.beginEdit>[0]);
	}

	function cambiarNombre(campo: HTMLInputElement) {
		const escrito = campo.value.trim();
		nombrePropio = escrito === centro ? '' : escrito;
		campo.value = nombrePropio || centro;
		pendiente = true;
		mensaje = '';
	}

	function presentar() {
		if (!mapa) return;
		confirmarCampo();
		presentando = mapa.getData();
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
		// Cada rama pasa al color que ocupa el mismo lugar en el tema nuevo
		const antes = mapa.theme.palette;
		for (const rama of mapa.nodeData.children ?? []) {
			const lugar = antes.indexOf(rama.branchColor ?? '');
			if (lugar >= 0) rama.branchColor = elegido.palette[lugar];
		}
		mapa.changeTheme(elegido);
		pintar(lienzo);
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
		{@render accion('Presentar', Presentation, presentar)}
		{@render accion('Abrir todo', ChevronsUpDown, () => abrirTodo(true))}
		{@render accion('Cerrar todo', ChevronsDownUp, () => abrirTodo(false))}
		{@render accion(
			enEsquema ? 'Ver como mapa' : 'Ver como esquema',
			enEsquema ? Network : ListTree,
			() => void alternarEsquema()
		)}
		{#if !enEsquema}
			<button
				type="button"
				onclick={() => {
					confirmarCampo();
					conPanel = !conPanel;
				}}
				aria-pressed={conPanel}
				class="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 aria-pressed:border-[#1f4f66] aria-pressed:bg-[#1f4f66] aria-pressed:text-white"
			>
				<PanelRight class="h-4 w-4" />
				{soloLectura ? 'Detalle' : 'Formato'}
			</button>
		{/if}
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
				class="flex items-center gap-2 rounded-lg bg-[#1f4f66] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
			>
				<Save class="h-4 w-4" />
				{guardando ? 'Guardando...' : 'Guardar'}
			</button>
		{/if}
	</header>
	<div class="relative min-h-0 flex-1" data-tema={tema}>
		<!-- Al tocar el mapa se sale primero del campo del panel, para no perder lo escrito -->
		<!-- svelte-ignore a11y_no_static_element_interactions (con teclado se edita con F2) -->
		<div
			bind:this={lienzo}
			class="h-full"
			onpointerdowncapture={confirmarPanel}
			ondblclick={editarCaja}
		></div>
		<!-- El esquema tapa el mapa sin ocultarlo: la librería necesita medir las cajas -->
		{#if enEsquema}
			<div bind:this={cajaEsquema} class="absolute inset-0 z-20 overflow-auto bg-white pl-10"></div>
		{:else if conPanel}
			{#if elegida}
				{#key elegida.id}
					<PanelCaja
						caja={elegida}
						{soloLectura}
						ramas={TEMAS[tema].tema.palette}
						centro={TEMAS[tema].tema.cssVar['--root-bgcolor']}
						alCambiar={cambiarCaja}
					/>
				{/key}
			{:else}
				<p
					class="absolute top-3 right-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500 shadow-lg"
				>
					Elegí una caja del mapa.
				</p>
			{/if}
		{/if}
	</div>
</div>

{#if presentando && plantillas}
	<Presentacion datos={presentando} {tema} {plantillas} alCerrar={() => (presentando = null)} />
{/if}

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
