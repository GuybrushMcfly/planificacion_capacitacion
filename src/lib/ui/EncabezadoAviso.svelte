<!-- Encabezado de color con el ícono en un círculo -->
<script lang="ts">
	import { VARIANTES, type Variante } from './variantes.ts';

	let { variante, titulo, id }: { variante: Variante; titulo: string; id: string } = $props();

	const estilo = $derived(VARIANTES[variante]);
</script>

<div class="{estilo.fondo} flex flex-col items-center justify-center py-6 text-white">
	<div class="girar mb-4 rounded-full border-4 border-white p-4" aria-hidden="true">
		<estilo.icono class="h-10 w-10" strokeWidth={3} />
	</div>
	<h2 {id} class="px-4 text-center text-lg font-semibold tracking-wide">{titulo}</h2>
</div>

<style>
	.girar {
		animation: girar 0.4s ease-out;
	}

	@keyframes girar {
		from {
			rotate: -90deg;
			scale: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.girar {
			animation: none;
		}
	}
</style>
