<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { FlaskConical, Plus, Search, Trash2 } from '@lucide/svelte';
	import { TEMAS, type ClaveTema } from '#lib/mapas/tema.ts';
	import ConfirmFeedbackModal from '#lib/ui/ConfirmFeedbackModal.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let busqueda = $state('');
	let orden = $state<'recientes' | 'nombre'>('recientes');

	// Mapa que se está por eliminar
	let aEliminar = $state<{ id: string; titulo: string } | null>(null);
	let eliminando = $state(false);
	let fallo = $state('');
	let formEliminar: HTMLFormElement;

	// Sin tildes ni mayúsculas, para que "evaluacion" encuentre "Evaluación"
	const simple = (texto: string) =>
		texto
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '')
			.toLowerCase();

	const visibles = $derived.by(() => {
		const buscado = simple(busqueda.trim());
		const hallados = data.mapas.filter((m) => simple(m.titulo).includes(buscado));
		// Ya vienen ordenados por fecha
		return orden === 'nombre'
			? hallados.toSorted((a, b) => a.titulo.localeCompare(b.titulo, 'es'))
			: hallados;
	});

	const fecha = (iso: string) =>
		new Date(iso).toLocaleDateString('es-AR', {
			timeZone: 'America/Argentina/Buenos_Aires',
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		});

	// Dibujo fijo con los colores del tema (no reproduce el contenido del mapa)
	const RAMAS = [
		{ x: 46, y: 22 },
		{ x: 46, y: 50 },
		{ x: 46, y: 78 },
		{ x: 154, y: 22 },
		{ x: 154, y: 50 },
		{ x: 154, y: 78 }
	];
	const colores = (tema: ClaveTema) => TEMAS[tema].tema;
</script>

<svelte:head>
	<title>Mis mapas | Planificación</title>
</svelte:head>

<div class="min-h-full bg-slate-50">
	<main class="mx-auto max-w-6xl px-6 py-8">
		<div class="mb-6 flex flex-wrap items-center gap-3">
			<h1 class="mr-auto text-2xl font-semibold text-slate-800">Mis mapas</h1>
			<label class="relative">
				<span class="sr-only">Buscar un mapa</span>
				<Search class="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
				<input
					type="search"
					bind:value={busqueda}
					placeholder="Buscar"
					class="w-56 rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-9 text-sm"
				/>
			</label>
			<label>
				<span class="sr-only">Ordenar por</span>
				<select
					bind:value={orden}
					class="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700"
				>
					<option value="recientes">Últimos modificados</option>
					<option value="nombre">Nombre</option>
				</select>
			</label>
		</div>

		<ul class="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-5">
			{#if data.puedeAgregar}
				<li>
					<a
						href={resolve('/mapas/nuevo')}
						class="flex h-full min-h-52 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-white text-sm font-semibold text-[#3b556e] hover:border-[#3b556e]"
					>
						<span class="rounded-full bg-[#3b556e] p-3 text-white"><Plus class="h-6 w-6" /></span>
						Nuevo mapa
					</a>
				</li>
			{/if}

			{#each visibles as mapa (mapa.id)}
				{@const tema = colores(mapa.tema)}
				<li
					class="group relative overflow-hidden rounded-xl border border-slate-200 bg-white hover:shadow-md"
				>
					<a class="block" href={resolve('/mapas/[id]', { id: mapa.id })}>
						<svg
							viewBox="0 0 200 100"
							class="block aspect-2/1 w-full border-b border-slate-100"
							aria-hidden="true"
						>
							{#each RAMAS as rama, i (i)}
								<path
									d="M 100 50 C {(100 + rama.x) / 2} 50 {(100 + rama.x) /
										2} {rama.y} {rama.x} {rama.y}"
									fill="none"
									stroke={tema.palette[i]}
									stroke-width="2.5"
								/>
								<rect
									x={rama.x - 16}
									y={rama.y - 6}
									width="32"
									height="12"
									rx="6"
									fill="white"
									stroke={tema.palette[i]}
									stroke-width="2"
								/>
							{/each}
							<rect
								x="76"
								y="39"
								width="48"
								height="22"
								rx="11"
								fill={tema.cssVar['--root-bgcolor']}
							/>
						</svg>
						<span class="block py-3 pr-11 pl-4">
							<span class="block truncate font-medium text-slate-800" title={mapa.titulo}>
								{mapa.titulo}
							</span>
							<span class="text-xs text-slate-500">
								{fecha(mapa.modificado_en)}{mapa.propio ? '' : ' · Compartido con vos'}
							</span>
						</span>
					</a>
					{#if mapa.propio}
						<button
							type="button"
							class="absolute right-2 bottom-3 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
							title="Eliminar"
							aria-label="Eliminar {mapa.titulo}"
							onclick={() => {
								fallo = '';
								aEliminar = mapa;
							}}
						>
							<Trash2 class="h-4 w-4" />
						</button>
					{/if}
				</li>
			{/each}
		</ul>

		{#if !visibles.length}
			<p class="mt-5 text-slate-500">
				{data.mapas.length ? 'Ningún mapa coincide con la búsqueda.' : 'Todavía no tenés mapas.'}
			</p>
		{/if}

		<a
			class="mt-8 inline-flex items-center gap-2 text-sm text-[#3b556e] underline"
			href={resolve('/mapas/prueba')}
		>
			<FlaskConical class="h-4 w-4" /> Mapa de prueba (se guarda en este navegador)
		</a>
	</main>
</div>

<form
	method="POST"
	action="?/eliminar"
	hidden
	bind:this={formEliminar}
	use:enhance={() => {
		eliminando = true;
		return async ({ result, update }) => {
			if (result.type === 'error') {
				fallo = (result.error as { message?: string }).message ?? 'No se pudo eliminar';
			} else {
				await update();
				aEliminar = null;
			}
			eliminando = false;
		};
	}}
>
	<input type="hidden" name="id" value={aEliminar?.id} />
</form>

<ConfirmFeedbackModal
	abierto={aEliminar !== null}
	alCancelar={() => (aEliminar = null)}
	alConfirmar={() => formEliminar.requestSubmit()}
	variante="error"
	titulo="¿Estás seguro?"
	mensaje="Estás por eliminar este mapa, para vos y para todas las personas con las que lo compartiste. No se puede deshacer."
	destacados={aEliminar ? [aEliminar.titulo] : []}
	error={fallo}
	textoConfirmar={eliminando ? 'ELIMINANDO...' : 'ELIMINAR'}
	deshabilitado={eliminando}
	focoInicial="cancelar"
/>
