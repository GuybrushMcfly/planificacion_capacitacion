<script lang="ts">
	import { Calendar, CheckCircle2, SquareCheck } from '@lucide/svelte';
	import { fecha, iniciales, PRIORIDADES, vencida } from './formato.ts';
	import type { Etiqueta, Miembro, Tarjeta } from './tipos.ts';

	interface Props {
		tarjeta: Tarjeta;
		miembros: Miembro[];
		etiquetas: Etiqueta[];
		lista: boolean;
		alAbrir: (tarjeta: Tarjeta) => void;
	}

	let { tarjeta, miembros, etiquetas, lista, alAbrir }: Props = $props();

	const completada = $derived(tarjeta.estado === 'completada');
	const puestas = $derived(etiquetas.filter((e) => tarjeta.etiquetas.includes(e.id)));
	const asignados = $derived(miembros.filter((m) => tarjeta.asignados.includes(m.usuario_id)));
</script>

<button
	type="button"
	onclick={() => alAbrir(tarjeta)}
	class="w-full rounded-lg border bg-white p-3 text-left shadow-sm hover:border-[#3b556e] {completada
		? 'border-green-300'
		: 'border-slate-200'} {lista ? 'flex flex-wrap items-center gap-x-4 gap-y-1' : 'block'}"
>
	<span
		class="block text-sm font-medium {lista ? 'mr-auto' : ''} {completada
			? 'text-slate-400 line-through'
			: ''}"
	>
		{#if completada}
			<CheckCircle2 class="mr-1 inline h-3.5 w-3.5 text-green-600" aria-label="Completada" />
		{/if}
		{tarjeta.titulo}
	</span>

	{#if tarjeta.prioridad !== 'baja' || tarjeta.etiqueta || puestas.length}
		<span class="flex flex-wrap gap-1 {lista ? '' : 'mt-2'}">
			{#if tarjeta.prioridad !== 'baja'}
				<span
					class="rounded-full px-1.5 py-0.5 text-[11px] font-semibold {PRIORIDADES[
						tarjeta.prioridad
					].clase}"
				>
					{PRIORIDADES[tarjeta.prioridad].nombre}
				</span>
			{/if}
			{#if tarjeta.etiqueta}
				<span class="rounded-full bg-blue-100 px-1.5 py-0.5 text-[11px] font-semibold">
					{tarjeta.etiqueta}
				</span>
			{/if}
			{#each puestas as etiqueta (etiqueta.id)}
				<span
					class="rounded-full border px-1.5 py-0.5 text-[11px] font-semibold text-slate-700"
					style="border-color: {etiqueta.color ??
						'#64748b'}; background-color: color-mix(in srgb, {etiqueta.color ??
						'#64748b'} 18%, white)"
				>
					{etiqueta.nombre}
				</span>
			{/each}
		</span>
	{/if}

	{#if tarjeta.fecha_vencimiento || tarjeta.checklist_total || asignados.length}
		<span class="flex items-center gap-3 text-xs text-slate-500 {lista ? '' : 'mt-2'}">
			{#if tarjeta.fecha_vencimiento}
				<span
					class="flex items-center gap-1 {vencida(tarjeta.fecha_vencimiento, tarjeta.estado)
						? 'font-semibold text-red-600'
						: ''}"
				>
					<Calendar class="h-3 w-3" />
					{fecha(tarjeta.fecha_vencimiento)}
				</span>
			{/if}
			{#if tarjeta.checklist_total}
				<span class="flex items-center gap-1">
					<SquareCheck class="h-3 w-3" />
					{tarjeta.checklist_completados}/{tarjeta.checklist_total}
				</span>
			{/if}
			<span class="ml-auto flex gap-1">
				{#each asignados as persona (persona.usuario_id)}
					<span
						title={persona.nombre}
						class="flex h-6 w-6 items-center justify-center rounded-full bg-[#3b556e] text-[10px] font-bold text-white"
					>
						{iniciales(persona.nombre)}
					</span>
				{/each}
			</span>
		</span>
	{/if}
</button>
