<script lang="ts">
	import { Calendar, DayGrid } from '@event-calendar/core';
	import '@event-calendar/core/index.css';
	import { CircleAlert, CircleCheck } from '@lucide/svelte';
	import { PRIORIDADES, vencida } from './formato.ts';
	import type { Tarjeta } from './tipos.ts';

	interface Props {
		tarjetas: Tarjeta[];
		alAbrir: (tarjeta: Tarjeta) => void;
	}

	let { tarjetas, alAbrir }: Props = $props();

	const vigentes = $derived(tarjetas.filter((t) => t.estado !== 'archivada'));
	const sinFecha = $derived(vigentes.filter((t) => !t.fecha_vencimiento).length);

	// La fecha va como texto: la librería la lee sin correr el día
	const eventos = $derived(
		vigentes.flatMap((t) => {
			if (!t.fecha_vencimiento) return [];
			const dia = t.fecha_vencimiento.slice(0, 10);
			const { fondo, texto } = PRIORIDADES[t.prioridad];
			const clase =
				t.estado === 'completada'
					? 'tarea-completada'
					: vencida(dia, t.estado)
						? 'tarea-vencida'
						: '';
			return {
				id: t.id,
				start: dia,
				end: dia,
				allDay: true,
				title: t.titulo,
				backgroundColor: fondo,
				textColor: texto,
				classNames: clase
			};
		})
	);

	// Un solo objeto de opciones: si se reemplazara, el calendario volvería al mes actual
	let opciones = $state<Calendar.Options>({
		view: 'dayGridMonth',
		locale: 'es-AR',
		timeZone: 'America/Argentina/Buenos_Aires',
		firstDay: 1,
		headerToolbar: { start: 'title', center: '', end: 'today prev,next' },
		buttonText: { today: 'Hoy', prev: 'Mes anterior', next: 'Mes siguiente' },
		eventClick: ({ event }: Calendar.EventClickInfo) => {
			const tarjeta = tarjetas.find((t) => t.id === event.id);
			if (tarjeta) alAbrir(tarjeta);
		}
	});

	$effect(() => {
		opciones.events = eventos;
	});
</script>

<div class="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
	{#each Object.values(PRIORIDADES) as { nombre, fondo } (nombre)}
		<span class="flex items-center gap-1.5">
			<span class="h-3 w-3 rounded" style="background-color: {fondo}"></span>
			{nombre}
		</span>
	{/each}
	<span class="flex items-center gap-1"><CircleAlert class="h-3.5 w-3.5" /> Vencida</span>
	<span class="flex items-center gap-1"><CircleCheck class="h-3.5 w-3.5" /> Completada</span>
	{#if sinFecha}
		<span class="ml-auto">
			{sinFecha === 1 ? '1 tarea sin fecha no aparece' : `${sinFecha} tareas sin fecha no aparecen`}
		</span>
	{/if}
</div>

<div class="calendario rounded-xl bg-white p-3">
	<Calendar plugins={[DayGrid]} options={opciones}>
		{#snippet eventContent({ event }: Calendar.EventContentInfo)}
			{@const clases = String(event.classNames)}
			{@const titulo = typeof event.title === 'string' ? event.title : ''}
			<span class="flex w-full min-w-0 items-center gap-1" title={titulo}>
				{#if clases === 'tarea-vencida'}
					<CircleAlert class="h-3.5 w-3.5 shrink-0" aria-label="Vencida" />
				{:else if clases === 'tarea-completada'}
					<CircleCheck class="h-3.5 w-3.5 shrink-0" aria-label="Completada" />
				{/if}
				<span class="titulo truncate">{titulo}</span>
			</span>
		{/snippet}
	</Calendar>
</div>

<style>
	.calendario :global(.ec-title) {
		font-size: 1.125rem;
	}
	.calendario :global(.ec-title::first-letter) {
		text-transform: uppercase;
	}
	.calendario :global(.ec-event) {
		cursor: pointer;
	}
	.calendario :global(.tarea-vencida) {
		outline: 2px solid #7f1d1d;
		outline-offset: 1px;
		font-weight: 700;
	}
	.calendario :global(.tarea-completada) {
		opacity: 0.55;
	}
	.calendario :global(.tarea-completada .titulo) {
		text-decoration: line-through;
	}
</style>
