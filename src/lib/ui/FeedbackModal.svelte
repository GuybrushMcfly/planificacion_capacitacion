<!-- Aviso de éxito, error, información o advertencia. Se cierra solo con CONTINUAR -->
<script lang="ts">
	import Dialogo from './Dialogo.svelte';
	import EncabezadoAviso from './EncabezadoAviso.svelte';
	import { VARIANTES, type Variante } from './variantes.ts';

	interface Props {
		abierto: boolean;
		alCerrar: () => void;
		titulo: string;
		mensaje: string;
		variante: Variante;
	}

	let { abierto, alCerrar, titulo, mensaje, variante }: Props = $props();

	const id = $props.id();
</script>

<Dialogo {abierto} etiqueta={id} class="w-[min(28rem,calc(100vw-2rem))] rounded-2xl">
	<EncabezadoAviso {id} {titulo} {variante} />
	<div class="bg-white px-8 py-8 text-center">
		<p class="mb-6">{mensaje}</p>
		<button
			type="button"
			data-foco
			onclick={alCerrar}
			class="{VARIANTES[variante].boton} h-9 rounded-full px-8 text-sm font-medium text-white"
		>
			CONTINUAR
		</button>
	</div>
</Dialogo>
