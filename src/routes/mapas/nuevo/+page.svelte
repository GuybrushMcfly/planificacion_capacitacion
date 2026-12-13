<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Editor from '#lib/mapas/Editor.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let pendiente = $state(false);
	// Una vez creado, lo que sigue se guarda sobre el mismo mapa
	let creado = $state.raw<{ id: string; modificadoEn: string } | null>(null);
	// Cambia para empezar otro mapa en blanco
	let vez = $state(0);

	// "Agregar mapa" desde el menú estando acá
	afterNavigate(({ from, to }) => {
		if (!from || from.route.id !== to?.route.id) return;
		creado = null;
		pendiente = false;
		vez += 1;
	});

	async function guardar(datos: unknown, tema: string, titulo: string) {
		const res = await fetch(creado ? `/api/mapas/${creado.id}` : '/api/mapas', {
			method: creado ? 'PUT' : 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ datos, tema, titulo, modificadoEn: creado?.modificadoEn })
		});
		const cuerpo = (await res.json()) as {
			mapa_id?: string;
			modificado_en?: string;
			message?: string;
		};
		if (!res.ok || !cuerpo.mapa_id || !cuerpo.modificado_en) throw new Error(cuerpo.message);
		creado = { id: cuerpo.mapa_id, modificadoEn: cuerpo.modificado_en };
		// Se pasa a la pantalla del mapa, salvo que haya salido o seguido escribiendo
		if (!pendiente && page.route.id === '/mapas/nuevo') {
			void goto(resolve('/mapas/[id]', { id: creado.id }), { replaceState: true });
		}
	}
</script>

<svelte:head>
	<title>Mapa nuevo | Planificación</title>
</svelte:head>

{#key vez}
	<Editor
		datos={{ nodeData: { id: data.raizId, topic: 'Mapa nuevo' } }}
		alGuardar={guardar}
		aviso="Todavía no se guardó"
		sinCrear={!creado}
		bind:pendiente
	/>
{/key}
