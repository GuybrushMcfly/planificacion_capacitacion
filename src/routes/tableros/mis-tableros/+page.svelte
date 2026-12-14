<script lang="ts">
	import { resolve } from '$app/paths';
	import Indicadores from '#lib/tableros/Indicadores.svelte';
	import Tabla from '#lib/tableros/Tabla.svelte';
	import {
		diasHasta,
		fecha,
		frase,
		momento,
		PRIORIDADES,
		ROLES,
		vencida
	} from '#lib/tableros/formato.ts';
	import type { TareaAsignada } from '#lib/tableros/tipos.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const filas = $derived(
		data.tableros.map((t) => {
			const mias = data.tareas.filter((x) => x.proyecto_id === t.id);
			const completadas = mias.filter((x) => x.tarjeta_estado === 'completada').length;
			return {
				...t,
				mias: mias.length,
				completadas,
				vencidas: mias.filter((x) => vencida(x.tarjeta_fecha_vencimiento, x.tarjeta_estado)).length,
				avance: mias.length ? Math.round((completadas / mias.length) * 100) : 0
			};
		})
	);

	type Fila = (typeof filas)[number];

	const indicadores = $derived.by(() => {
		const pendientes = data.tareas.filter((t) => t.tarjeta_estado !== 'completada');
		const vencidas = pendientes.filter((t) =>
			vencida(t.tarjeta_fecha_vencimiento, t.tarjeta_estado)
		).length;
		return [
			{ nombre: 'Tableros', valor: data.tableros.length },
			{ nombre: 'Tareas asignadas', valor: data.tareas.length },
			{ nombre: 'Completadas', valor: data.tareas.length - pendientes.length },
			{ nombre: 'Vencidas', valor: vencidas, alerta: vencidas > 0 },
			{
				nombre: 'Alta prioridad',
				valor: pendientes.filter((t) => ['urgente', 'alta'].includes(t.tarjeta_prioridad)).length
			},
			{
				nombre: 'Vencen esta semana',
				valor: pendientes.filter((t) => {
					if (!t.tarjeta_fecha_vencimiento) return false;
					const dias = diasHasta(t.tarjeta_fecha_vencimiento);
					return dias >= 0 && dias <= 7;
				}).length
			}
		];
	});
</script>

<svelte:head>
	<title>Mis tableros | Planificación</title>
</svelte:head>

{#snippet tablero(id: string, nombre: string)}
	{#if data.puedeAbrir}
		<a class="text-[#1f4f66] hover:underline" href={resolve('/tableros/[id]', { id })}>{nombre}</a>
	{:else}
		{nombre}
	{/if}
{/snippet}

{#snippet tarea(id: string, tarjeta: string, titulo: string)}
	{#if data.puedeAbrir}
		<a
			class="font-medium hover:underline"
			href="{resolve('/tableros/[id]', { id })}?tarjeta={tarjeta}"
		>
			{titulo}
		</a>
	{:else}
		<span class="font-medium">{titulo}</span>
	{/if}
{/snippet}

<div class="min-h-full bg-slate-50">
	<main class="space-y-6 px-6 py-8">
		<h1 class="text-2xl font-semibold text-slate-800">Mis tableros</h1>

		<Indicadores datos={indicadores} />

		<Tabla
			titulo="Tableros"
			vacio="Todavía no sos parte de ningún tablero."
			{filas}
			clave={(f: Fila) => f.id}
			columnas={[
				{ nombre: 'Tablero', valor: (f: Fila) => f.nombre },
				{ nombre: 'Mi rol', valor: (f: Fila) => ROLES[f.mi_rol] },
				{ nombre: 'Mis tareas', valor: (f: Fila) => f.mias },
				{ nombre: 'Completadas', valor: (f: Fila) => f.completadas },
				{ nombre: 'Vencidas', valor: (f: Fila) => f.vencidas },
				{ nombre: 'Mi avance', valor: (f: Fila) => f.avance }
			]}
		>
			{#snippet fila(f: Fila)}
				<td>{@render tablero(f.id, f.nombre)}</td>
				<td>{ROLES[f.mi_rol]}</td>
				<td>{f.mias}</td>
				<td>{f.completadas}</td>
				<td class={f.vencidas ? 'font-semibold text-red-600' : ''}>{f.vencidas}</td>
				<td>{f.mias ? `${f.avance}%` : '—'}</td>
			{/snippet}
		</Tabla>

		<Tabla
			titulo="Tareas asignadas"
			vacio="No tenés tareas asignadas."
			filas={data.tareas}
			clave={(t: TareaAsignada) => t.tarjeta_id}
			columnas={[
				{ nombre: 'Tarea', valor: (t: TareaAsignada) => t.tarjeta_titulo },
				{ nombre: 'Tablero', valor: (t: TareaAsignada) => t.proyecto_nombre },
				{ nombre: 'Etapa', valor: (t: TareaAsignada) => t.columna_nombre },
				{
					nombre: 'Prioridad',
					valor: (t: TareaAsignada) => PRIORIDADES[t.tarjeta_prioridad].orden
				},
				{
					nombre: 'Vence',
					valor: (t: TareaAsignada) => t.tarjeta_fecha_vencimiento ?? '9999-12-31'
				}
			]}
		>
			{#snippet fila(t: TareaAsignada)}
				<td>{@render tarea(t.proyecto_id, t.tarjeta_id, t.tarjeta_titulo)}</td>
				<td>{t.proyecto_nombre}</td>
				<td>{t.columna_nombre}</td>
				<td>
					<span
						class="rounded-full px-2 py-0.5 text-xs font-semibold {PRIORIDADES[t.tarjeta_prioridad]
							.clase}"
					>
						{PRIORIDADES[t.tarjeta_prioridad].nombre}
					</span>
				</td>
				<td
					class="whitespace-nowrap {vencida(t.tarjeta_fecha_vencimiento, t.tarjeta_estado)
						? 'font-semibold text-red-600'
						: ''}"
				>
					{t.tarjeta_fecha_vencimiento ? fecha(t.tarjeta_fecha_vencimiento) : '—'}
				</td>
			{/snippet}
		</Tabla>

		<section class="rounded-xl border border-slate-200 bg-white">
			<h2 class="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">
				Actividad reciente
			</h2>
			<ul class="max-h-96 divide-y divide-slate-100 overflow-y-auto px-4">
				{#each data.actividad as m (m.id)}
					<li class="py-2.5 text-sm">
						<span class="font-semibold">{m.usuario_nombre}</span>
						{frase(m)}
						{#if m.tarjeta_id && m.tarjeta_titulo}
							· {@render tarea(m.proyecto_id, m.tarjeta_id, m.tarjeta_titulo)}
						{/if}
						<span class="text-slate-500">
							en {@render tablero(m.proyecto_id, m.proyecto_nombre)} · {momento(m.creado_en)}
						</span>
					</li>
				{:else}
					<li class="py-6 text-center text-sm text-slate-500">Sin actividad reciente.</li>
				{/each}
			</ul>
		</section>
	</main>
</div>
