<!-- Avisos sin leer al ingresar. Solo se cierra con "Entendido", que los marca como leídos -->
<script lang="ts">
	import { Check, Info, Megaphone, TriangleAlert, Wrench } from '@lucide/svelte';
	import Dialogo from './Dialogo.svelte';
	import { bloquesDe, type Novedad } from './novedades.ts';

	let { novedades }: { novedades: Novedad[] } = $props();

	const TIPOS = {
		novedad: {
			circulo: 'bg-orange-100 text-orange-600',
			icono: Megaphone,
			etiqueta: 'NUEVO',
			color: 'text-orange-700'
		},
		fix: {
			circulo: 'bg-emerald-100 text-emerald-600',
			icono: Wrench,
			etiqueta: 'MEJORA',
			color: 'text-emerald-700'
		},
		informacion: {
			circulo: 'bg-blue-100 text-blue-600',
			icono: Info,
			etiqueta: 'AVISO',
			color: 'text-blue-700'
		},
		advertencia: {
			circulo: 'bg-amber-100 text-amber-600',
			icono: TriangleAlert,
			etiqueta: 'ATENCIÓN',
			color: 'text-amber-700'
		}
	};
	const tipoDe = (tipo: string) =>
		Object.hasOwn(TIPOS, tipo) ? TIPOS[tipo as keyof typeof TIPOS] : TIPOS.informacion;

	let leidas = $state<string[]>([]);
	let enviando = $state(false);

	const pendientes = $derived(novedades.filter((n) => !leidas.includes(n.id)));
	// Una bienvenida se muestra sola; el resto viene después
	const bienvenida = $derived(pendientes.find((n) => n.tipo === 'bienvenida'));
	const visibles = $derived(bienvenida ? [bienvenida] : pendientes);

	const id = $props.id();

	async function entendido() {
		const ids = visibles.map((n) => n.id);
		enviando = true;
		try {
			await fetch('/api/novedades/leer', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ ids })
			});
		} catch {
			// Si no se pudo registrar, el aviso vuelve a mostrarse en el próximo ingreso
		}
		enviando = false;
		leidas = [...leidas, ...ids];
	}
</script>

{#snippet mensaje(texto: string)}
	<div class="mt-2 space-y-3.5 text-sm leading-relaxed text-slate-600">
		{#each bloquesDe(texto) as bloque, i (i)}
			<div class="flex gap-3">
				{#if bloque.paso}
					<span
						class="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-orange-100 text-xs font-bold text-orange-700"
					>
						{bloque.paso}
					</span>
				{/if}
				<!-- prettier-ignore -->
				<p class="min-w-0 flex-1 whitespace-pre-line">{#each bloque.partes as parte, j (j)}{#if parte.negrita}<strong class="font-semibold text-slate-900">{parte.texto}</strong>{:else}{parte.texto}{/if}{/each}</p>
			</div>
		{/each}
	</div>
{/snippet}

<Dialogo
	abierto={pendientes.length > 0}
	etiqueta={id}
	class="w-[min(48rem,calc(100vw-2rem))] rounded-2xl"
>
	<div class="flex items-center justify-between gap-3 bg-orange-500 px-7 py-6">
		<h2 {id} class="text-2xl font-bold text-white">{bienvenida?.titulo ?? 'Novedades'}</h2>
		{#if !bienvenida}
			<span class="rounded-full bg-white px-3 py-1 text-xs font-bold text-orange-700">
				{visibles.length}
				{visibles.length === 1 ? 'nueva' : 'nuevas'}
			</span>
		{/if}
	</div>

	<div class="bg-slate-50 px-6 pt-5 pb-6">
		<ul class="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
			{#each visibles as n (n.id)}
				{#if n.tipo === 'bienvenida'}
					<!-- El título ya está en el encabezado -->
					<li>{@render mensaje(n.mensaje)}</li>
				{:else}
					{@const tipo = tipoDe(n.tipo)}
					<li class="flex gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5">
						<span
							class="{tipo.circulo} mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full"
						>
							<tipo.icono class="h-4 w-4" />
						</span>
						<div class="min-w-0 flex-1">
							<div class="flex items-start justify-between gap-3">
								<p class="text-[15px] font-semibold text-slate-900">{n.titulo}</p>
								<span class="{tipo.color} shrink-0 pt-0.5 text-[10px] font-bold tracking-wide">
									{tipo.etiqueta}
								</span>
							</div>
							{@render mensaje(n.mensaje)}
						</div>
					</li>
				{/if}
			{/each}
		</ul>

		<button
			type="button"
			data-foco
			onclick={entendido}
			disabled={enviando}
			class="mt-5 flex h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-orange-500 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-50"
		>
			<Check class="h-4 w-4" /> Entendido
		</button>
	</div>
</Dialogo>
