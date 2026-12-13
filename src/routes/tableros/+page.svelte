<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Pencil, Plus, Search, Trash2, Users } from '@lucide/svelte';
	import { pedir } from '#lib/tableros/api.ts';
	import { iniciales, ROLES } from '#lib/tableros/formato.ts';
	import FormTablero from '#lib/tableros/FormTablero.svelte';
	import type { DatosTablero, Tablero } from '#lib/tableros/tipos.ts';
	import ConfirmFeedbackModal from '#lib/ui/ConfirmFeedbackModal.svelte';
	import FeedbackModal from '#lib/ui/FeedbackModal.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let busqueda = $state('');
	let creando = $state(false);
	let editando = $state<Tablero | null>(null);
	let aArchivar = $state<Tablero | null>(null);
	let ocupado = $state(false);
	let fallo = $state('');

	// Sin tildes ni mayúsculas
	const simple = (texto: string) =>
		texto
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '')
			.toLowerCase();

	const visibles = $derived(
		data.tableros.filter((t) => simple(t.nombre).includes(simple(busqueda.trim())))
	);

	async function hacer(accion: () => Promise<unknown>) {
		if (ocupado) return false;
		ocupado = true;
		try {
			await accion();
			return true;
		} catch (error) {
			fallo = (error as Error).message;
			return false;
		} finally {
			ocupado = false;
		}
	}

	async function crear(datos: DatosTablero) {
		let id = '';
		const bien = await hacer(async () => {
			id = (await pedir<{ id: string }>('/api/tableros', datos)).id;
		});
		if (bien) await goto(resolve('/tableros/[id]', { id }));
	}

	async function editar(id: string, datos: DatosTablero) {
		if (await hacer(() => pedir(`/api/tableros/${id}`, { op: 'tablero.editar', ...datos }))) {
			await invalidate('app:tableros');
			editando = null;
		}
	}

	async function archivar(id: string) {
		const bien = await hacer(() => pedir(`/api/tableros/${id}`, { op: 'tablero.archivar' }));
		aArchivar = null;
		if (bien) await invalidate('app:tableros');
	}
</script>

<svelte:head>
	<title>Gestionar tableros | Planificación</title>
</svelte:head>

<div class="min-h-full bg-slate-50">
	<main class="px-6 py-8">
		<div class="mb-6 flex flex-wrap items-center gap-3">
			<h1 class="text-2xl font-semibold text-slate-800">Tableros</h1>
			<label class="relative min-w-0 flex-1 basis-56 sm:max-w-xl">
				<span class="sr-only">Buscar un tablero</span>
				<Search class="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
				<input
					type="search"
					bind:value={busqueda}
					placeholder="Buscar"
					class="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm"
				/>
			</label>
		</div>

		<ul class="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-5">
			<li>
				<button
					type="button"
					onclick={() => (creando = true)}
					class="flex h-full min-h-40 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-white text-sm font-semibold text-[#3b556e] hover:border-[#3b556e]"
				>
					<span class="rounded-full bg-[#3b556e] p-3 text-white"><Plus class="h-6 w-6" /></span>
					Nuevo tablero
				</button>
			</li>

			{#each visibles as tablero (tablero.id)}
				<li class="relative overflow-hidden rounded-xl bg-white shadow-sm hover:shadow-md">
					<a class="flex h-full flex-col" href={resolve('/tableros/[id]', { id: tablero.id })}>
						<span
							class="flex items-center px-4 py-3"
							style="background-color: {tablero.color ?? '#154d71'}"
						>
							<span
								class="flex h-11 w-11 items-center justify-center rounded-lg bg-white/25 text-xs font-bold text-white"
							>
								{tablero.clave || iniciales(tablero.nombre)}
							</span>
						</span>
						<span class="block flex-1 border-x border-b border-slate-200 px-4 py-3">
							<span class="block truncate text-sm font-semibold" title={tablero.nombre}>
								{tablero.nombre}
							</span>
							<span class="mt-1 line-clamp-2 block min-h-8 text-xs text-slate-500">
								{tablero.descripcion || 'Sin descripción'}
							</span>
							<span class="mt-2 flex items-center gap-3 text-xs text-slate-500">
								<span class="flex items-center gap-1">
									<Users class="h-3.5 w-3.5" />
									{tablero.total_miembros}
								</span>
								<span>
									{tablero.total_tarjetas}
									{tablero.total_tarjetas === 1 ? 'tarea' : 'tareas'}
								</span>
								<span class="ml-auto">{ROLES[tablero.mi_rol]}</span>
							</span>
						</span>
					</a>
					{#if tablero.mi_rol === 'admin'}
						<div class="absolute top-4 right-3 flex gap-1">
							<button
								type="button"
								onclick={() => (editando = tablero)}
								title="Editar"
								aria-label="Editar {tablero.nombre}"
								class="rounded-lg bg-white/20 p-2 text-white hover:bg-white/40"
							>
								<Pencil class="h-4 w-4" />
							</button>
							<button
								type="button"
								onclick={() => (aArchivar = tablero)}
								title="Archivar"
								aria-label="Archivar {tablero.nombre}"
								class="rounded-lg bg-white/20 p-2 text-white hover:bg-white/40"
							>
								<Trash2 class="h-4 w-4" />
							</button>
						</div>
					{/if}
				</li>
			{/each}
		</ul>

		{#if !visibles.length}
			<p class="mt-5 text-slate-500">
				{data.tableros.length
					? 'Ningún tablero coincide con la búsqueda.'
					: 'Todavía no sos parte de ningún tablero.'}
			</p>
		{/if}
	</main>
</div>

{#if creando}
	<FormTablero guardando={ocupado} alGuardar={crear} alCerrar={() => (creando = false)} />
{/if}

{#if editando}
	{@const id = editando.id}
	<FormTablero
		tablero={editando}
		guardando={ocupado}
		alGuardar={(datos: DatosTablero) => editar(id, datos)}
		alCerrar={() => (editando = null)}
	/>
{/if}

<ConfirmFeedbackModal
	abierto={aArchivar !== null}
	alCancelar={() => (aArchivar = null)}
	alConfirmar={() => aArchivar && archivar(aArchivar.id)}
	variante="error"
	titulo="¿Estás seguro?"
	mensaje="Vas a archivar el tablero para todas las personas que participan, acá y en SICaP. No se puede deshacer desde la app."
	destacados={aArchivar ? [aArchivar.nombre] : []}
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
