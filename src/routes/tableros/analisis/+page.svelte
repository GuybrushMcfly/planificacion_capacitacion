<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Indicadores from '#lib/tableros/Indicadores.svelte';
	import Tabla from '#lib/tableros/Tabla.svelte';
	import { fecha, PRIORIDADES } from '#lib/tableros/formato.ts';
	import type { Analisis, ResumenTarjeta } from '#lib/tableros/tipos.ts';
	import type { PageProps } from './$types';

	type Etapa = Analisis['por_columna'][number];
	type Persona = Analisis['miembros'][number];

	let { data }: PageProps = $props();

	const avance = (hechas: number, total: number) =>
		total ? Math.round((hechas / total) * 100) : 0;

	const columna = (id: string) =>
		data.analisis?.por_columna.find((c) => c.columna_id === id)?.nombre ?? '';

	const indicadores = $derived.by(() => {
		const t = data.analisis?.totales;
		if (!t) return [];
		return [
			{ nombre: 'Tareas', valor: t.total },
			{ nombre: 'Completadas', valor: t.completadas },
			{ nombre: 'Pendientes', valor: t.pendientes },
			{ nombre: 'Urgentes', valor: t.urgentes },
			{ nombre: 'Vencidas', valor: t.vencidas, alerta: t.vencidas > 0 },
			{ nombre: 'Vencen en 7 días', valor: t.proximas_a_vencer },
			{ nombre: 'Sin asignar', valor: t.sin_asignar },
			{ nombre: 'Miembros', valor: data.analisis?.miembros.length ?? 0 },
			{ nombre: 'Avance', valor: `${t.porcentaje_completado}%` }
		];
	});

	const listas = $derived(
		data.analisis
			? [
					{ titulo: 'Vencidas', filas: data.analisis.vencidas },
					{ titulo: 'Próximas a vencer', filas: data.analisis.proximas_a_vencer },
					{ titulo: 'Urgentes', filas: data.analisis.urgentes },
					{ titulo: 'Sin asignar', filas: data.analisis.sin_asignar }
				].filter((l) => l.filas.length)
			: []
	);
</script>

<svelte:head>
	<title>Análisis de tableros | Planificación</title>
</svelte:head>

<div class="min-h-full bg-slate-50">
	<main class="space-y-6 px-6 py-8">
		<div class="flex flex-wrap items-center gap-3">
			<h1 class="text-2xl font-semibold text-slate-800">Análisis tableros</h1>
			<select
				aria-label="Tablero"
				value={data.elegido}
				onchange={(e) => goto(resolve(`/tableros/analisis?tablero=${e.currentTarget.value}`))}
				class="min-w-0 flex-1 basis-72 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:max-w-xl"
			>
				<option value="" disabled>Elegí un tablero</option>
				{#each data.tableros as t (t.id)}
					<option value={t.id}>{t.nombre}</option>
				{/each}
			</select>
		</div>

		{#if !data.analisis}
			<p class="text-slate-500">
				{data.tableros.length
					? 'Elegí un tablero para ver sus métricas.'
					: 'Todavía no sos parte de ningún tablero.'}
			</p>
		{:else}
			<Indicadores datos={indicadores} />

			{#key data.elegido}
				<Tabla
					titulo="Por etapas"
					vacio="Este tablero no tiene columnas."
					filas={data.analisis.por_columna}
					clave={(c: Etapa) => c.columna_id}
					columnas={[
						{ nombre: 'Etapa', valor: (c: Etapa) => c.nombre },
						{ nombre: 'Tareas', valor: (c: Etapa) => c.total },
						{ nombre: 'Completadas', valor: (c: Etapa) => c.completadas },
						{ nombre: 'Pendientes', valor: (c: Etapa) => c.pendientes },
						{ nombre: 'Avance', valor: (c: Etapa) => avance(c.completadas, c.total) }
					]}
				>
					{#snippet fila(c: Etapa)}
						<td class="font-medium">{c.nombre}</td>
						<td>{c.total}</td>
						<td>{c.completadas}</td>
						<td>{c.pendientes}</td>
						<td>{avance(c.completadas, c.total)}%</td>
					{/snippet}
				</Tabla>

				<Tabla
					titulo="Miembros"
					vacio="Sin miembros con datos."
					filas={data.analisis.miembros}
					clave={(m: Persona) => m.usuario_id}
					columnas={[
						{ nombre: 'Miembro', valor: (m: Persona) => m.nombre },
						{ nombre: 'Tareas', valor: (m: Persona) => m.total },
						{ nombre: 'Completadas', valor: (m: Persona) => m.completadas },
						{ nombre: 'Urgentes', valor: (m: Persona) => m.urgentes },
						{ nombre: 'Pendientes', valor: (m: Persona) => m.pendientes },
						{ nombre: 'Vencidas', valor: (m: Persona) => m.vencidas },
						{ nombre: 'Avance', valor: (m: Persona) => avance(m.completadas, m.total) }
					]}
				>
					{#snippet fila(m: Persona)}
						<td class="font-medium">{m.nombre}</td>
						<td>{m.total}</td>
						<td>{m.completadas}</td>
						<td>{m.urgentes}</td>
						<td>{m.pendientes}</td>
						<td class={m.vencidas ? 'font-semibold text-red-600' : ''}>{m.vencidas}</td>
						<td>{avance(m.completadas, m.total)}%</td>
					{/snippet}
				</Tabla>

				{#each listas as lista (lista.titulo)}
					<Tabla
						titulo="{lista.titulo} ({lista.filas.length})"
						vacio="No hay tareas."
						filas={lista.filas}
						clave={(t: ResumenTarjeta) => t.id}
						columnas={[
							{ nombre: 'Tarea', valor: (t: ResumenTarjeta) => t.titulo },
							{ nombre: 'Etapa', valor: (t: ResumenTarjeta) => columna(t.columna_id) },
							{ nombre: 'Prioridad', valor: (t: ResumenTarjeta) => PRIORIDADES[t.prioridad].orden },
							{
								nombre: 'Vence',
								valor: (t: ResumenTarjeta) => t.fecha_vencimiento ?? '9999-12-31'
							},
							{ nombre: 'Asignados', valor: (t: ResumenTarjeta) => t.asignados?.join(', ') ?? '' }
						]}
					>
						{#snippet fila(t: ResumenTarjeta)}
							<td class="font-medium">{t.titulo}</td>
							<td>{columna(t.columna_id)}</td>
							<td>{PRIORIDADES[t.prioridad].nombre}</td>
							<td>{t.fecha_vencimiento ? fecha(t.fecha_vencimiento) : '—'}</td>
							<td>{t.asignados?.join('; ') || '—'}</td>
						{/snippet}
					</Tabla>
				{/each}
			{/key}
		{/if}
	</main>
</div>
