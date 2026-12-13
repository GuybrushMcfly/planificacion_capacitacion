<!-- Pregunta antes de abandonar una pantalla con cambios sin guardar -->
<script lang="ts">
	import ConfirmFeedbackModal from './ConfirmFeedbackModal.svelte';

	interface Props {
		abierto: boolean;
		// Si la pantalla cuenta los cambios
		cantidad?: number;
		// Reemplaza el texto de siempre
		descripcion?: string;
		alCancelar: () => void;
		alConfirmar: () => void;
	}

	let { abierto, cantidad, descripcion, alCancelar, alConfirmar }: Props = $props();

	const cambios = $derived(
		cantidad === undefined ? 'cambios' : `${cantidad} ${cantidad === 1 ? 'cambio' : 'cambios'}`
	);
</script>

<ConfirmFeedbackModal
	{abierto}
	{alCancelar}
	{alConfirmar}
	variante="error"
	titulo="Hay cambios sin guardar"
	mensaje={descripcion ?? `Tenés ${cambios} sin guardar. Si salís, se pierden.`}
	textoCancelar="SEGUIR EDITANDO"
	textoConfirmar="SALIR SIN GUARDAR"
	focoInicial="cancelar"
/>
