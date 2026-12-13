<script lang="ts">
	import { browser } from '$app/env';
	import Editor from '#lib/mapas/Editor.svelte';
	import { EJEMPLO } from '#lib/mapas/ejemplo.ts';

	const CLAVE = 'mapaDePrueba';

	function leer(): unknown {
		try {
			return JSON.parse(localStorage.getItem(CLAVE) ?? '') as unknown;
		} catch {
			return EJEMPLO;
		}
	}

	function guardar(datos: unknown, tema: string, titulo: string) {
		localStorage.setItem(`${CLAVE}Titulo`, titulo);
		localStorage.setItem(CLAVE, JSON.stringify(datos));
		localStorage.setItem(`${CLAVE}Tema`, tema);
		return Promise.resolve();
	}
</script>

<svelte:head>
	<title>Mapa de prueba | Planificación</title>
</svelte:head>

{#if browser}
	<Editor
		datos={leer()}
		tituloInicial={localStorage.getItem(`${CLAVE}Titulo`) ?? undefined}
		temaInicial={localStorage.getItem(`${CLAVE}Tema`) ?? undefined}
		alGuardar={guardar}
		aviso="Prueba: se guarda solo en este navegador"
	/>
{/if}
