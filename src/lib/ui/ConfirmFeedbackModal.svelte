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
		// Valores con problema, remarcados aparte para que no se pierdan en el texto
		destacados?: string[];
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
		destacados = [],
		error,
		focoInicial = 'confirmar',
		children
	}: Props = $props();

	const id = $props.id();
</script>

<Dialogo {abierto} etiqueta={id} class="w-[min(28rem,calc(100vw-2rem))] rounded-2xl">
	<EncabezadoAviso {id} {titulo} {variante} />
	<div class="bg-white px-8 py-8 text-center">
		<p class="mb-4">{mensaje}</p>
		{#if destacados.length}
			<div class="mb-6 flex flex-wrap justify-center gap-2">
				{#each destacados as valor (valor)}
					<span
						class="rounded-md border-2 border-red-500 bg-red-50 px-3 py-1 text-lg font-bold text-red-700"
					>
						{valor}
					</span>
				{/each}
			</div>
		{/if}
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
