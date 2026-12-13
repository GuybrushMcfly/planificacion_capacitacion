<!-- Columnas y tarjetas, en vista de tablero o de lista, con arrastrar -->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import { dndzone, dragHandle, dragHandleZone, type DndEvent } from 'svelte-dnd-action';
	import { GripVertical, Pencil, Plus, Trash2 } from '@lucide/svelte';
	import TarjetaMini from './TarjetaMini.svelte';
	import type { Columna, Etiqueta, Miembro, Tarjeta } from './tipos.ts';

	interface Props {
		columnas: Columna[];
		// Las que se ven, con los filtros aplicados
		tarjetas: Tarjeta[];
		miembros: Miembro[];
		etiquetas: Etiqueta[];
		lista: boolean;
		escribir: boolean;
		// Falso con filtros puestos: las posiciones no serían las reales
		arrastrarTarjetas: boolean;
		alAbrir: (tarjeta: Tarjeta) => void;
		alNuevaTarea: (columnaId: string) => void;
		alEditarColumna: (columna: Columna) => void;
		alEliminarColumna: (columna: Columna) => void;
		alMoverColumna: (id: string, orden: number) => void;
		alMoverTarjeta: (id: string, columnaId: string, orden: number) => void;
	}

	let {
		columnas,
		tarjetas,
		miembros,
		etiquetas,
		lista,
		escribir,
		arrastrarTarjetas,
		alAbrir,
		alNuevaTarea,
		alEditarColumna,
		alEliminarColumna,
		alMoverColumna,
		alMoverTarjeta
	}: Props = $props();

	const DURACION = 150;

	type Zona = Columna & { tarjetas: Tarjeta[] };

	// Se reordena en pantalla mientras se arrastra y se vuelve a armar cuando llegan datos
	let zonas = $derived(
		columnas.map((c) => ({ ...c, tarjetas: tarjetas.filter((t) => t.columna_id === c.id) }))
	);

	function moverColumna(e: CustomEvent<DndEvent<Zona>>) {
		zonas = e.detail.items;
		const id = e.detail.info.id;
		const indice = zonas.findIndex((z) => z.id === id);
		const destino = columnas[indice];
		if (destino && destino.id !== id) alMoverColumna(id, destino.orden);
	}

	function ordenar(columnaId: string, items: Tarjeta[]) {
		zonas = zonas.map((z) => (z.id === columnaId ? { ...z, tarjetas: items } : z));
	}

	function soltar(columnaId: string, e: CustomEvent<DndEvent<Tarjeta>>) {
		ordenar(columnaId, e.detail.items);
		const id = e.detail.info.id;
		const indice = e.detail.items.findIndex((t) => t.id === id);
		// La columna de origen también avisa: solo interesa la de destino
		if (indice < 0) return;

		const antes = tarjetas.filter((t) => t.columna_id === columnaId);
		const ocupante = antes[indice];
		if (ocupante?.id === id) return;
		const final = (antes.at(-1)?.orden ?? -1) + 1;
		alMoverTarjeta(id, columnaId, ocupante?.orden ?? final);
	}
</script>

<div
	class={lista
		? 'flex flex-col gap-3'
		: 'flex min-h-0 flex-1 items-start gap-4 overflow-x-auto pb-4'}
	use:dragHandleZone={{
		items: zonas,
		type: 'columna',
		flipDurationMs: DURACION,
		dragDisabled: !escribir || lista,
		dropTargetStyle: {}
	}}
	onconsider={(e: CustomEvent<DndEvent<Zona>>) => (zonas = e.detail.items)}
	onfinalize={moverColumna}
>
	{#each zonas as columna (columna.id)}
		{@const total = tarjetas.filter((t) => t.columna_id === columna.id).length}
		{@const llena = columna.limite !== null && total >= columna.limite}
		<section
			animate:flip={{ duration: DURACION }}
			class="flex flex-col overflow-hidden rounded-xl border border-slate-200 {lista
				? ''
				: 'max-h-full min-w-72 flex-1'}"
		>
			<header
				class="flex items-center gap-2 px-3 py-2.5 text-white"
				style="background-color: {columna.color}"
			>
				{#if escribir && !lista}
					<span use:dragHandle aria-label="Mover la columna {columna.nombre}" class="cursor-grab">
						<GripVertical class="h-4 w-4 opacity-70" />
					</span>
				{/if}
				<h2 class="truncate text-sm font-semibold">{columna.nombre}</h2>
				<span
					class="rounded-full px-2 py-0.5 text-xs font-medium {llena
						? 'bg-red-600'
						: 'bg-white/25'}"
				>
					{total}{columna.limite !== null ? `/${columna.limite}` : ''}
				</span>
				{#if escribir}
					<button
						type="button"
						onclick={() => alEditarColumna(columna)}
						title="Editar columna"
						aria-label="Editar la columna {columna.nombre}"
						class="ml-auto rounded p-1 hover:bg-white/25"
					>
						<Pencil class="h-3.5 w-3.5" />
					</button>
					<button
						type="button"
						onclick={() => alEliminarColumna(columna)}
						title="Eliminar columna"
						aria-label="Eliminar la columna {columna.nombre}"
						class="rounded p-1 hover:bg-white/25"
					>
						<Trash2 class="h-3.5 w-3.5" />
					</button>
				{/if}
			</header>

			<div
				class="flex min-h-0 flex-col gap-2 p-2 {lista ? '' : 'overflow-y-auto'}"
				style="background-color: color-mix(in srgb, {columna.color} 10%, #f8fafc)"
			>
				<ul
					class="flex min-h-12 flex-col gap-2"
					aria-label="Tareas de {columna.nombre}"
					use:dndzone={{
						items: columna.tarjetas,
						type: 'tarjeta',
						flipDurationMs: DURACION,
						dragDisabled: !escribir || !arrastrarTarjetas,
						dropTargetStyle: { outline: '2px dashed #60a5fa' }
					}}
					onconsider={(e: CustomEvent<DndEvent<Tarjeta>>) => ordenar(columna.id, e.detail.items)}
					onfinalize={(e: CustomEvent<DndEvent<Tarjeta>>) => soltar(columna.id, e)}
				>
					{#each columna.tarjetas as tarjeta (tarjeta.id)}
						<li animate:flip={{ duration: DURACION }}>
							<TarjetaMini {tarjeta} {miembros} {etiquetas} {lista} {alAbrir} />
						</li>
					{/each}
				</ul>
				{#if escribir}
					<button
						type="button"
						disabled={llena}
						onclick={() => alNuevaTarea(columna.id)}
						class="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white/70 py-2 text-xs font-medium text-slate-500 hover:border-[#3b556e] hover:text-[#3b556e] disabled:cursor-not-allowed disabled:opacity-50"
					>
						<Plus class="h-3.5 w-3.5" />
						{llena ? 'Columna completa' : 'Agregar tarea'}
					</button>
				{/if}
			</div>
		</section>
	{/each}
</div>
