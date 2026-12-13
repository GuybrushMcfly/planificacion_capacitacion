<script lang="ts">
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { RefreshCw } from '@lucide/svelte';
	import Compartir from '#lib/mapas/Compartir.svelte';
	import Editor from '#lib/mapas/Editor.svelte';
	import { conectarMapa } from '#lib/mapas/enVivo.ts';
	import ConfirmFeedbackModal from '#lib/ui/ConfirmFeedbackModal.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Fecha de la última versión guardada: la base rechaza si otra persona guardó después
	let version = $derived(data.modificadoEn);

	let pendiente = $state(false);
	let guardando = false;
	// Cambia para volver a armar el editor con lo que se leyó de nuevo
	let recarga = $state(0);

	let presentes = $state<string[]>([]);
	let nombres = $state<Record<string, string>>({});
	let novedad = $state('');
	let atrasado = $state(false);
	let canal: ReturnType<typeof conectarMapa> | undefined;

	const nombreDe = (id: string) => nombres[id] ?? 'Otra persona';
	const iniciales = (nombre: string) =>
		nombre
			.split(/[\s,]+/)
			.slice(0, 2)
			.map((palabra) => palabra[0])
			.join('');

	async function leerNombres() {
		const res = await fetch(`/api/mapas/${data.id}/miembros`);
		if (!res.ok) return;
		const { miembros } = (await res.json()) as {
			miembros: { usuario_id: string; nombre: string }[];
		};
		nombres = Object.fromEntries(miembros.map((m) => [m.usuario_id, m.nombre]));
	}

	async function recargar() {
		await invalidateAll();
		pendiente = false;
		atrasado = false;
		recarga += 1;
	}

	let preguntarRecarga = $state(false);

	function recargarAMano() {
		if (pendiente) preguntarRecarga = true;
		else void recargar();
	}

	async function alGuardado(modificadoEn: string, usuarioId: string) {
		if (modificadoEn === version) return;
		const quien = usuarioId ? nombreDe(usuarioId) : 'Otra persona';
		// Recargar solo no puede pisar nada: ni cambios, ni un campo a medio escribir
		const ocupado =
			pendiente ||
			guardando ||
			document.querySelector('dialog[open]') !== null ||
			document.activeElement?.closest('[data-panel], #input-box, .outliner-container') != null;
		if (ocupado) {
			novedad = `${quien} guardó cambios`;
			atrasado = true;
			return;
		}
		await recargar();
		novedad = `Se cargaron cambios de ${usuarioId ? quien : 'otra persona'}`;
	}

	onMount(() => {
		canal = conectarMapa(data.id, {
			alCambiarPresentes: (ids) => {
				presentes = ids;
				if (ids.some((id) => !nombres[id])) void leerNombres();
			},
			alGuardado: (modificadoEn, usuarioId) => void alGuardado(modificadoEn, usuarioId)
		});
		void leerNombres();
		return () => canal?.cerrar();
	});

	async function guardar(datos: unknown, tema: string, titulo: string) {
		guardando = true;
		try {
			const res = await fetch(`/api/mapas/${data.id}`, {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ datos, tema, titulo, modificadoEn: version })
			});
			const cuerpo = (await res.json()) as { modificado_en?: string; message?: string };
			if (!res.ok || !cuerpo.modificado_en) throw new Error(cuerpo.message);
			version = cuerpo.modificado_en;
			atrasado = false;
			novedad = '';
			canal?.avisarGuardado(cuerpo.modificado_en);
		} finally {
			guardando = false;
		}
	}
</script>

<svelte:head>
	<title>Mapa | Planificación</title>
</svelte:head>

{#key recarga}
	<Editor
		datos={data.datos}
		tituloInicial={data.titulo}
		temaInicial={data.tema}
		alGuardar={guardar}
		soloLectura={data.soloLectura}
		aviso={data.soloLectura ? 'Solo lectura' : ''}
		bind:pendiente
	>
		{#snippet acciones()}
			<span class="flex items-center gap-2 text-sm" aria-live="polite">
				{#if atrasado}
					<span class="text-amber-700">{novedad}</span>
					<button
						type="button"
						onclick={recargarAMano}
						class="flex items-center gap-1 rounded-lg border border-amber-400 px-2 py-1 text-amber-800"
					>
						<RefreshCw class="h-4 w-4" /> Recargar
					</button>
				{:else if novedad}
					<span class="text-slate-500">{novedad}</span>
				{/if}
				{#each presentes as id (id)}
					<span
						class="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white"
						title="{nombreDe(id)} tiene el mapa abierto"
						aria-label="{nombreDe(id)} tiene el mapa abierto"
						role="img"
					>
						{iniciales(nombreDe(id))}
					</span>
				{/each}
			</span>
			<Compartir mapaId={data.id} propio={data.propio} />
		{/snippet}
	</Editor>
{/key}

<ConfirmFeedbackModal
	abierto={preguntarRecarga}
	alCancelar={() => (preguntarRecarga = false)}
	alConfirmar={() => {
		preguntarRecarga = false;
		void recargar();
	}}
	variante="error"
	titulo="Recargar el mapa"
	mensaje="Vas a perder tus cambios sin guardar. ¿Estás seguro?"
	textoConfirmar="RECARGAR"
	focoInicial="cancelar"
/>
