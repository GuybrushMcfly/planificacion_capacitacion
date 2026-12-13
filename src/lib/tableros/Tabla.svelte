<!-- Tabla con buscador, orden por columna y páginas -->
<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from '@lucide/svelte';

	interface Props {
		titulo: string;
		columnas: { nombre: string; valor: (fila: T) => string | number }[];
		filas: T[];
		clave: (fila: T) => string;
		// Las celdas de una fila, en el orden de las columnas
		fila: Snippet<[T]>;
		vacio: string;
	}

	let { titulo, columnas, filas, clave, fila, vacio }: Props = $props();

	const POR_PAGINA = 20;

	let busqueda = $state('');
	let orden = $state<{ columna: number; asc: boolean } | null>(null);
	let pagina = $state(1);

	const simple = (texto: string) =>
		texto
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '')
			.toLowerCase();

	const ordenadas = $derived.by(() => {
		const buscado = simple(busqueda.trim());
		const halladas = filas.filter((f) =>
			columnas.some((c) => simple(String(c.valor(f))).includes(buscado))
		);
		const por = orden && columnas[orden.columna];
		if (!orden || !por) return halladas;
		const sentido = orden.asc ? 1 : -1;
		return halladas.toSorted((a, b) => {
			const [x, y] = [por.valor(a), por.valor(b)];
			return (
				sentido *
				(typeof x === 'number' && typeof y === 'number'
					? x - y
					: String(x).localeCompare(String(y), 'es'))
			);
		});
	});

	const paginas = $derived(Math.max(1, Math.ceil(ordenadas.length / POR_PAGINA)));
	const actual = $derived(Math.min(pagina, paginas));
	const visibles = $derived(ordenadas.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA));

	function ordenarPor(columna: number) {
		orden = { columna, asc: orden?.columna === columna ? !orden.asc : true };
		pagina = 1;
	}
</script>

<section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
	<div class="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
		<h2 class="mr-auto text-sm font-semibold text-slate-700">{titulo}</h2>
		{#if filas.length}
			<input
				type="search"
				placeholder="Buscar"
				aria-label="Buscar en {titulo}"
				bind:value={busqueda}
				oninput={() => (pagina = 1)}
				class="w-52 rounded-lg border border-slate-300 px-3 py-1 text-sm"
			/>
		{/if}
	</div>

	{#if !visibles.length}
		<p class="px-4 py-6 text-center text-sm text-slate-500">
			{filas.length ? 'Nada coincide con la búsqueda.' : vacio}
		</p>
	{:else}
		<div class="overflow-x-auto">
			<table class="w-full text-sm">
				<thead class="bg-slate-50 text-left text-xs text-slate-500 uppercase">
					<tr>
						{#each columnas as columna, i (columna.nombre)}
							<th
								class="px-4 py-2 font-semibold"
								aria-sort={orden?.columna === i
									? orden.asc
										? 'ascending'
										: 'descending'
									: undefined}
							>
								<button
									type="button"
									class="flex items-center gap-1 uppercase"
									onclick={() => ordenarPor(i)}
								>
									{columna.nombre}
									{#if orden?.columna === i}
										{#if orden.asc}
											<ChevronUp class="h-3 w-3" />
										{:else}
											<ChevronDown class="h-3 w-3" />
										{/if}
									{/if}
								</button>
							</th>
						{/each}
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100 [&_td]:px-4 [&_td]:py-2.5">
					{#each visibles as item (clave(item))}
						<tr class="hover:bg-slate-50">{@render fila(item)}</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}

	{#if paginas > 1}
		<div
			class="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-2 text-xs text-slate-500"
		>
			<button
				type="button"
				aria-label="Página anterior"
				disabled={actual === 1}
				onclick={() => (pagina = actual - 1)}
				class="rounded p-1 hover:bg-slate-100 disabled:opacity-30"
			>
				<ChevronLeft class="h-4 w-4" />
			</button>
			{actual} / {paginas}
			<button
				type="button"
				aria-label="Página siguiente"
				disabled={actual === paginas}
				onclick={() => (pagina = actual + 1)}
				class="rounded p-1 hover:bg-slate-100 disabled:opacity-30"
			>
				<ChevronRight class="h-4 w-4" />
			</button>
		</div>
	{/if}
</section>
