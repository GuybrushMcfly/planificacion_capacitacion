<!-- El mismo aspecto de FeedbackModal para preguntar "¿continuar igual?" -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Dialogo from './Dialogo.svelte';
	import EncabezadoAviso from './EncabezadoAviso.svelte';
	import { VARIANTES, type Variante } from './variantes.ts';

	interface Props {
		abierto: boolean;
		alCancelar: () => void;
		alConfirmar: () => void;
		titulo: string;
		mensaje: string;
		variante: Variante;
		textoCancelar?: string;
		textoConfirmar?: string;
		deshabilitado?: boolean;
		// Nombre de lo afectado: va remarcado dentro del mensaje, donde diga %s
		destacado?: string;
		// Se muestra dentro del modal: si no, parece que el botón no hace nada
		error?: string;
		// "cancelar" cuando confirmar por reflejo (Enter) es riesgoso
		focoInicial?: 'confirmar' | 'cancelar';
		// Algo que hay que elegir antes de confirmar
		children?: Snippet;
	}

	let {
		abierto,
		alCancelar,
		alConfirmar,
		titulo,
		mensaje,
		variante,
		textoCancelar = 'CANCELAR',
		textoConfirmar = 'CONTINUAR',
		deshabilitado = false,
		destacado = '',
		error,
		focoInicial = 'confirmar',
		children
	}: Props = $props();

	const id = $props.id();
	// Se parte el mensaje y no el resultado: el nombre puede traer cualquier texto
	const partes = $derived(mensaje.split('%s'));
</script>

<Dialogo {abierto} etiqueta={id} class="w-[min(28rem,calc(100vw-2rem))] rounded-2xl">
	<EncabezadoAviso {id} {titulo} {variante} />
	<div class="bg-white px-8 py-8 text-center">
		<p class="mb-6 wrap-anywhere">
			{partes[0]}{#if partes.length > 1}<strong class="font-bold text-red-700 uppercase">
					{destacado}
				</strong>{partes[1]}{/if}
		</p>
		{@render children?.()}
		{#if error}
			<p role="alert" class="mb-4 text-sm font-medium text-red-700">{error}</p>
		{/if}
		<div class="flex items-center justify-center gap-3">
			<button
				type="button"
				data-foco={focoInicial === 'cancelar' ? true : undefined}
				onclick={alCancelar}
				class="h-9 rounded-full border border-slate-200 bg-white px-6 text-sm font-medium hover:bg-slate-100"
			>
				{textoCancelar}
			</button>
			<button
				type="button"
				data-foco={focoInicial === 'confirmar' ? true : undefined}
				disabled={deshabilitado}
				onclick={alConfirmar}
				class="{VARIANTES[variante]
					.boton} h-9 rounded-full px-6 text-sm font-medium text-white disabled:opacity-50"
			>
				{textoConfirmar}
			</button>
		</div>
	</div>
</Dialogo>
