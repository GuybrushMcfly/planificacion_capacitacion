<!-- Base de los modales: un <dialog> nativo. Dentro, el elemento con data-foco recibe el foco -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		abierto: boolean;
		// id del título
		etiqueta: string;
		// Con Escape o clic afuera. Sin esto, el diálogo solo se cierra con sus botones
		alDescartar?: () => void;
		class?: string;
		children: Snippet;
	}

	let { abierto, etiqueta, alDescartar, class: clase = '', children }: Props = $props();

	let ventana: HTMLDialogElement;
	// Para no cerrar al soltar afuera un arrastre que empezó adentro
	let apoyoAfuera = false;

	function mostrar() {
		ventana.showModal();
		ventana.querySelector<HTMLElement>('[data-foco]')?.focus();
	}

	$effect(() => {
		if (abierto && !ventana.open) mostrar();
		else if (!abierto && ventana.open) ventana.close();
	});

	function alTeclear(e: KeyboardEvent) {
		if (e.key !== 'Escape') return;
		e.preventDefault();
		e.stopPropagation();
		alDescartar?.();
	}
</script>

<dialog
	bind:this={ventana}
	aria-labelledby={etiqueta}
	class="animacion m-auto overflow-hidden p-0 text-slate-800 shadow-xl backdrop:bg-black/50 {clase}"
	onkeydown={alTeclear}
	oncancel={(e) => e.preventDefault()}
	onclose={() => abierto && mostrar()}
	onpointerdown={(e) => (apoyoAfuera = e.target === ventana)}
	onclick={(e) => apoyoAfuera && e.target === ventana && alDescartar?.()}
>
	{#if abierto}
		{@render children()}
	{/if}
</dialog>

<style>
	.animacion[open] {
		animation: aparecer 0.2s ease-out;
	}

	@keyframes aparecer {
		from {
			opacity: 0;
			scale: 0.92;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.animacion[open] {
			animation: none;
		}
	}
</style>
