<!-- Modal con encabezado para formularios y paneles. No es para avisos ni confirmaciones -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { X } from '@lucide/svelte';
	import Dialogo from './Dialogo.svelte';

	interface Props {
		titulo: string;
		alCerrar: () => void;
		// Panel pegado a la derecha, de alto completo
		lateral?: boolean;
		ancho?: string;
		children: Snippet;
	}

	let { titulo, alCerrar, lateral = false, ancho = 'max-w-md', children }: Props = $props();

	const id = $props.id();
</script>

<Dialogo
	abierto
	etiqueta={id}
	alDescartar={alCerrar}
	class="w-[calc(100vw-2rem)] {ancho} {lateral
		? 'mr-0 h-dvh max-h-dvh rounded-l-2xl'
		: 'rounded-2xl'}"
>
	<div class="flex max-h-[92dvh] flex-col bg-white {lateral ? 'h-full max-h-full' : ''}">
		<div class="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
			<h2 {id} class="font-semibold">{titulo}</h2>
			<button
				type="button"
				onclick={alCerrar}
				aria-label="Cerrar"
				class="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
			>
				<X class="h-5 w-5" />
			</button>
		</div>
		<div class="min-h-0 flex-1 overflow-y-auto px-6 py-5">
			{@render children()}
		</div>
	</div>
</Dialogo>
