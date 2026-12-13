<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		CalendarDays,
		Columns3,
		List,
		Pencil,
		Plus,
		Tag,
		Trash2,
		Users
	} from '@lucide/svelte';
	import { pedir } from '#lib/tableros/api.ts';
	import Calendario from '#lib/tableros/Calendario.svelte';
	import DetalleTarea from '#lib/tableros/DetalleTarea.svelte';
	import FormColumna from '#lib/tableros/FormColumna.svelte';
	import FormTablero from '#lib/tableros/FormTablero.svelte';
	import { PRIORIDADES, ROLES } from '#lib/tableros/formato.ts';
	import Lienzo from '#lib/tableros/Lienzo.svelte';
	import PanelEtiquetas from '#lib/tableros/PanelEtiquetas.svelte';
	import PanelMiembros from '#lib/tableros/PanelMiembros.svelte';
	import {
		puedeEscribir,
		type Columna,
		type DatosColumna,
		type DatosTablero,
		type Tarjeta
	} from '#lib/tableros/tipos.ts';
	import ConfirmFeedbackModal from '#lib/ui/ConfirmFeedbackModal.svelte';
	import FeedbackModal from '#lib/ui/FeedbackModal.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const tablero = $derived(data.tablero);
	const escribir = $derived(puedeEscribir(tablero.mi_rol));
	const administrar = $derived(tablero.mi_rol === 'admin');

	let ocupado = $state(false);
	let fallo = $state('');

	async function hacer(cuerpo: object): Promise<{ id?: string } | null> {
		if (ocupado) return null;
		ocupado = true;
		try {
			const respuesta = await pedir<{ id?: string } | null>(`/api/tableros/${tablero.id}`, cuerpo);
			await invalidate('app:tablero');
			return respuesta ?? {};
		} catch (error) {
			fallo = (error as Error).message;
			// Lo que se movió en pantalla vuelve a como está guardado
			await invalidate('app:tablero');
			return null;
		} finally {
			ocupado = false;
		}
	}

	// --- Vista y filtros ---

	const VISTAS = [
		{ id: 'tablero', nombre: 'Tablero', icono: Columns3 },
		{ id: 'lista', nombre: 'Lista', icono: List },
		{ id: 'calendario', nombre: 'Calendario', icono: CalendarDays }
	] as const;
	let vista = $state<(typeof VISTAS)[number]['id']>('tablero');
	let persona = $state('');
	let prioridad = $state('');
	let etiqueta = $state('');
	const filtrando = $derived(persona !== '' || prioridad !== '' || etiqueta !== '');

	const visibles = $derived(
		data.tarjetas.filter(
			(t) =>
				(persona === '' ||
					(persona === 'nadie' ? !t.asignados.length : t.asignados.includes(persona))) &&
				(prioridad === '' || t.prioridad === prioridad) &&
				(etiqueta === '' || t.etiquetas.includes(etiqueta))
		)
	);

	// --- Lo que está abierto ---

	// La tarea abierta, o la columna donde se está por crear una. Desde la dirección: ?tarjeta=
	let abierta = $state<{ id: string } | { columna: string } | null>(
		page.url.searchParams.has('tarjeta') ? { id: page.url.searchParams.get('tarjeta') ?? '' } : null
	);
	const idAbierto = $derived(abierta && 'id' in abierta ? abierta.id : null);
	const tarjetaAbierta = $derived(data.tarjetas.find((t) => t.id === idAbierto));

	// Cambia al abrir otra: así el detalle arranca de cero
	const claveAbierta = $derived.by(() => {
		if (!abierta) return '';
		if ('columna' in abierta) return abierta.columna;
		return tarjetaAbierta?.id ?? '';
	});

	let panel = $state<'miembros' | 'etiquetas' | null>(null);
	let editandoTablero = $state(false);
	let archivando = $state(false);
	let columnaForm = $state<{ columna?: Columna } | null>(null);
	let aEliminar = $state<Columna | null>(null);
	let destino = $state('');

	const otras = $derived(data.columnas.filter((c) => c.id !== aEliminar?.id));
	const conTareas = $derived(data.tarjetas.some((t) => t.columna_id === aEliminar?.id));

	async function guardarColumna(datos: DatosColumna) {
		const id = columnaForm?.columna?.id;
		const cuerpo = id ? { op: 'columna.editar', id, ...datos } : { op: 'columna.crear', ...datos };
		if (await hacer(cuerpo)) columnaForm = null;
	}

	async function eliminarColumna() {
		if (!aEliminar) return;
		await hacer({
			op: 'columna.eliminar',
			id: aEliminar.id,
			destino: conTareas ? destino : null
		});
		aEliminar = null;
	}

	async function editarTablero(datos: DatosTablero) {
		if (await hacer({ op: 'tablero.editar', ...datos })) editandoTablero = false;
	}

	async function archivar() {
		ocupado = true;
		try {
			await pedir(`/api/tableros/${tablero.id}`, { op: 'tablero.archivar' });
			await goto(resolve('/tableros'));
		} catch (error) {
			fallo = (error as Error).message;
		} finally {
			ocupado = false;
			archivando = false;
		}
	}

	const boton =
		'flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50';
	const filtro =
		'min-w-0 flex-1 basis-40 sm:max-w-56 sm:flex-none sm:basis-auto rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700';
</script>

<svelte:head>
	<title>{tablero.nombre} | Planificación</title>
</svelte:head>

<div class="flex h-full flex-col bg-slate-50 px-3 py-3 sm:px-6 sm:py-4">
	<!-- Arriba, qué tablero es y cómo verlo; abajo, filtros a la izquierda y acciones a la derecha -->
	<div class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
		<div class="flex min-w-0 flex-1 basis-72 items-center gap-2">
			<a
				href={resolve('/tableros')}
				class="{boton} shrink-0"
				aria-label="Volver a Tableros"
				title="Volver a Tableros"
			>
				<ArrowLeft class="h-4 w-4" /> <span class="hidden sm:inline">Tableros</span>
			</a>
			<span
				class="h-3 w-3 shrink-0 rounded-full"
				style="background-color: {tablero.color ?? '#154d71'}"
			></span>
			<h1 class="min-w-0 text-lg font-semibold break-words text-slate-800 sm:text-xl">
				{tablero.nombre}
			</h1>
			{#if !escribir}
				<span class="shrink-0 rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold">
					{ROLES[tablero.mi_rol]}: solo lectura
				</span>
			{/if}
		</div>

		<div
			class="flex w-full rounded-lg border border-slate-300 bg-white p-0.5 sm:w-auto"
			role="group"
			aria-label="Vista"
		>
			{#each VISTAS as { id, nombre, icono: Icono } (id)}
				<button
					type="button"
					aria-pressed={vista === id}
					onclick={() => (vista = id)}
					class="flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-sm {vista ===
					id
						? 'bg-[#3b556e] font-semibold text-white'
						: 'text-slate-700 hover:bg-slate-100'}"
				>
					<Icono class="h-4 w-4" />
					{nombre}
				</button>
			{/each}
		</div>
	</div>

	<div class="mb-4 flex flex-wrap items-center gap-2">
		<div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
			<select bind:value={persona} aria-label="Filtrar por persona" class={filtro}>
				<option value="">Todas las personas</option>
				<option value="nadie">Sin asignar</option>
				{#each data.miembros as miembro (miembro.usuario_id)}
					<option value={miembro.usuario_id}>{miembro.nombre}</option>
				{/each}
			</select>
			<select bind:value={prioridad} aria-label="Filtrar por prioridad" class={filtro}>
				<option value="">Todas las prioridades</option>
				{#each Object.entries(PRIORIDADES) as [valor, { nombre }] (valor)}
					<option value={valor}>{nombre}</option>
				{/each}
			</select>
			{#if data.etiquetas.length}
				<select bind:value={etiqueta} aria-label="Filtrar por etiqueta" class={filtro}>
					<option value="">Todas las etiquetas</option>
					{#each data.etiquetas as e (e.id)}
						<option value={e.id}>{e.nombre}</option>
					{/each}
				</select>
			{/if}
			{#if filtrando}
				<button
					type="button"
					class="text-sm text-[#3b556e] underline"
					onclick={() => (persona = prioridad = etiqueta = '')}
				>
					Quitar filtros
				</button>
			{/if}
		</div>

		<div class="ml-auto flex items-center gap-2">
			<button
				type="button"
				class={boton}
				onclick={() => (panel = 'etiquetas')}
				aria-label="Etiquetas"
				title="Etiquetas"
			>
				<Tag class="h-4 w-4" /> <span class="hidden md:inline">Etiquetas</span>
			</button>
			<button
				type="button"
				class={boton}
				onclick={() => (panel = 'miembros')}
				aria-label="Miembros ({data.miembros.length})"
				title="Miembros"
			>
				<Users class="h-4 w-4" />
				<span class="hidden md:inline">Miembros</span>
				<span class="text-slate-500">{data.miembros.length}</span>
			</button>
			{#if administrar}
				<button
					type="button"
					class={boton}
					onclick={() => (editandoTablero = true)}
					aria-label="Editar el tablero"
					title="Editar el tablero"
				>
					<Pencil class="h-4 w-4" />
				</button>
				<button
					type="button"
					class={boton}
					onclick={() => (archivando = true)}
					aria-label="Archivar el tablero"
					title="Archivar el tablero"
				>
					<Trash2 class="h-4 w-4" />
				</button>
			{/if}
			{#if escribir && vista !== 'calendario'}
				<button
					type="button"
					onclick={() => (columnaForm = {})}
					class="flex items-center gap-1.5 rounded-lg bg-[#3b556e] px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-white"
				>
					<Plus class="h-4 w-4" /> Nueva columna
				</button>
			{/if}
		</div>
	</div>

	{#if filtrando && escribir && vista !== 'calendario'}
		<p class="mb-3 text-xs text-slate-500">Con filtros no se pueden arrastrar tareas.</p>
	{/if}

	<div class="flex min-h-0 flex-1 flex-col {vista === 'tablero' ? '' : 'overflow-y-auto'}">
		{#if vista === 'calendario'}
			<Calendario tarjetas={visibles} alAbrir={(t: Tarjeta) => (abierta = { id: t.id })} />
		{:else}
			<Lienzo
				columnas={data.columnas}
				tarjetas={visibles}
				miembros={data.miembros}
				etiquetas={data.etiquetas}
				lista={vista === 'lista'}
				{escribir}
				arrastrarTarjetas={!filtrando && !ocupado}
				alAbrir={(t: Tarjeta) => (abierta = { id: t.id })}
				alNuevaTarea={(columna: string) => (abierta = { columna })}
				alEditarColumna={(columna: Columna) => (columnaForm = { columna })}
				alEliminarColumna={(columna: Columna) => {
					aEliminar = columna;
					destino = data.columnas.find((c) => c.id !== columna.id)?.id ?? '';
				}}
				alMoverColumna={(id: string, orden: number) => hacer({ op: 'columna.mover', id, orden })}
				alMoverTarjeta={(id: string, columna: string, orden: number) =>
					hacer({ op: 'tarjeta.mover', id, columna, orden })}
			/>
			{#if !data.columnas.length}
				<p class="text-slate-500">Este tablero todavía no tiene columnas.</p>
			{/if}
		{/if}
	</div>
</div>

{#if claveAbierta}
	{#key claveAbierta}
		<DetalleTarea
			tableroId={tablero.id}
			tarjeta={tarjetaAbierta}
			columnaInicial={abierta && 'columna' in abierta ? abierta.columna : ''}
			columnas={data.columnas}
			miembros={data.miembros}
			etiquetas={data.etiquetas}
			{escribir}
			{ocupado}
			{hacer}
			alCerrar={() => (abierta = null)}
			alCrear={(id: string) => (abierta = { id })}
		/>
	{/key}
{/if}

{#if panel === 'miembros'}
	<PanelMiembros
		miembros={data.miembros}
		personas={data.personas}
		{administrar}
		{ocupado}
		{hacer}
		alCerrar={() => (panel = null)}
	/>
{:else if panel === 'etiquetas'}
	<PanelEtiquetas
		etiquetas={data.etiquetas}
		{escribir}
		{ocupado}
		{hacer}
		alCerrar={() => (panel = null)}
	/>
{/if}

{#if editandoTablero}
	<FormTablero
		{tablero}
		guardando={ocupado}
		alGuardar={editarTablero}
		alCerrar={() => (editandoTablero = false)}
	/>
{/if}

{#if columnaForm}
	<FormColumna
		columna={columnaForm.columna}
		guardando={ocupado}
		alGuardar={guardarColumna}
		alCerrar={() => (columnaForm = null)}
	/>
{/if}

<ConfirmFeedbackModal
	abierto={aEliminar !== null}
	alCancelar={() => (aEliminar = null)}
	alConfirmar={eliminarColumna}
	variante="error"
	titulo="¿Estás seguro?"
	mensaje={!conTareas
		? 'Vas a eliminar esta columna. No se puede deshacer.'
		: otras.length
			? 'Vas a eliminar esta columna. No se puede deshacer. Sus tareas pasan a:'
			: 'Es la única columna y tiene tareas: creá otra para poder moverlas.'}
	destacados={aEliminar ? [aEliminar.nombre] : []}
	textoConfirmar="ELIMINAR"
	deshabilitado={ocupado || (conTareas && !destino)}
	focoInicial="cancelar"
>
	{#if conTareas && otras.length}
		<select
			bind:value={destino}
			aria-label="Columna de destino"
			class="mb-5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700"
		>
			{#each otras as columna (columna.id)}
				<option value={columna.id}>{columna.nombre}</option>
			{/each}
		</select>
	{/if}
</ConfirmFeedbackModal>

<ConfirmFeedbackModal
	abierto={archivando}
	alCancelar={() => (archivando = false)}
	alConfirmar={archivar}
	variante="error"
	titulo="¿Estás seguro?"
	mensaje="Vas a archivar el tablero para todas las personas que participan, acá y en SICaP. No se puede deshacer desde la app."
	destacados={[tablero.nombre]}
	textoConfirmar={ocupado ? 'ARCHIVANDO...' : 'ARCHIVAR'}
	deshabilitado={ocupado}
	focoInicial="cancelar"
/>

<FeedbackModal
	abierto={fallo !== ''}
	alCerrar={() => (fallo = '')}
	variante="error"
	titulo="No se pudo"
	mensaje={fallo}
/>
