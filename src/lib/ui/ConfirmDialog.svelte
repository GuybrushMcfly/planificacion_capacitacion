<!-- Confirmación antes de una acción. "danger" para las que borran datos -->
<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import { X } from '@lucide/svelte';
	import Dialogo from './Dialogo.svelte';

	interface Props {
		abierto: boolean;
		// Cancelar, la X, Escape o clic afuera (salvo bloqueante)
		alCancelar: () => void;
		alConfirmar?: () => void;
		titulo: string;
		icono?: Component<{ class?: string }>;
		// Tarjeta de contexto, por ejemplo "Mapa" y su nombre
		contextoRotulo?: string;
		contexto?: string;
		descripcion?: string;
		// "ok" es lo que pasa de bueno (✓); "aviso", lo que se pierde o hay que tener en cuenta (!)
		items?: { tipo: 'ok' | 'aviso'; texto: string }[];
		nota?: string;
		children?: Snippet;
		// Se muestra dentro del diálogo: si no, parece que el botón no hace nada
		error?: string;
		textoCancelar?: string;
		textoConfirmar?: string;
		iconoConfirmar?: Component<{ class?: string }>;
		textoProcesando?: string;
		procesando?: boolean;
		// Diálogo solo informativo, sin botón de acción
		sinConfirmar?: boolean;
		variante?: 'primary' | 'danger';
		// No se cierra con Escape ni clic afuera
		bloqueante?: boolean;
		// En acciones que borran, "cancelar"
		focoInicial?: 'confirmar' | 'cancelar';
	}

	let {
		abierto,
		alCancelar,
		alConfirmar,
		titulo,
		icono: Icono,
		contextoRotulo,
		contexto,
		descripcion,
		items = [],
		nota,
		children,
		error,
		textoCancelar = 'Cancelar',
		textoConfirmar = 'Confirmar',
		iconoConfirmar: IconoConfirmar,
		textoProcesando,
		procesando = false,
		sinConfirmar = false,
		variante = 'primary',
		bloqueante = false,
		focoInicial = 'confirmar'
	}: Props = $props();

	const id = $props.id();

	const ESTILOS = {
		primary: {
			encabezado: 'from-orange-500 to-orange-600',
			boton: 'bg-orange-500 hover:bg-orange-600',
			acento: 'border-l-orange-500',
			aviso: 'border-orange-500/30 bg-orange-500/10',
			avisoIcono: 'bg-orange-500'
		},
		danger: {
			encabezado: 'from-red-600 to-red-700',
			boton: 'bg-red-600 hover:bg-red-700',
			acento: 'border-l-red-600',
			aviso: 'border-red-500/30 bg-red-500/10',
			avisoIcono: 'bg-red-600'
		}
	};
	const estilo = $derived(ESTILOS[variante]);
</script>

<Dialogo
	{abierto}
	etiqueta={id}
	alDescartar={bloqueante ? undefined : alCancelar}
	class="w-[min(36rem,calc(100vw-2rem))] rounded-xl"
>
	<div
		class="{estilo.encabezado} flex items-center justify-between gap-3 bg-linear-to-r px-5 py-4 text-white shadow-md"
	>
		<h2
			{id}
			class="flex items-center gap-3 text-lg leading-snug font-bold [text-shadow:0_1px_3px_rgb(0_0_0/0.35)]"
		>
			{#if Icono}
				<span
					class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/30"
				>
					<Icono class="h-5 w-5" />
				</span>
			{/if}
			{titulo}
		</h2>
		{#if !bloqueante}
			<button
				type="button"
				onclick={alCancelar}
				aria-label="Cerrar"
				class="shrink-0 rounded-md p-1.5 text-white/90 hover:bg-white/20 hover:text-white"
			>
				<X class="h-5 w-5" />
			</button>
		{/if}
	</div>

	<div class="flex flex-col gap-4 bg-white px-5 py-5">
		{#if contexto}
			<div
				class="{estilo.acento} rounded-lg border border-l-4 border-slate-200 bg-white px-4 py-3 shadow-sm"
			>
				{#if contextoRotulo}
					<div class="mb-1 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
						{contextoRotulo}
					</div>
				{/if}
				<div class="text-sm leading-snug font-bold break-words">{contexto}</div>
			</div>
		{/if}

		{#if descripcion}
			<p class="text-sm leading-relaxed text-slate-700">{descripcion}</p>
		{/if}

		{#if items.length}
			<ul class="flex flex-col gap-2">
				{#each items as item, i (i)}
					<li
						class="flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium {item.tipo ===
						'ok'
							? 'border-green-500/30 bg-green-500/10'
							: estilo.aviso}"
					>
						<span
							aria-hidden="true"
							class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm {item.tipo ===
							'ok'
								? 'bg-green-600'
								: estilo.avisoIcono}"
						>
							{item.tipo === 'ok' ? '✓' : '!'}
						</span>
						<span class="leading-snug">{item.texto}</span>
					</li>
				{/each}
			</ul>
		{/if}

		{#if nota}
			<p class="border-t border-slate-200 pt-3 text-xs text-slate-500 italic">{nota}</p>
		{/if}

		{@render children?.()}

		{#if error}
			<div
				role="alert"
				class="rounded-lg border border-amber-400 bg-amber-100 px-4 py-3 text-sm font-medium text-amber-900"
			>
				{error}
			</div>
		{/if}
	</div>

	<div class="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-100 px-5 py-4">
		<button
			type="button"
			data-foco={focoInicial === 'cancelar' ? true : undefined}
			disabled={procesando && bloqueante}
			onclick={alCancelar}
			class="h-9 rounded-md border border-slate-200 bg-white px-4 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
		>
			{textoCancelar}
		</button>
		{#if !sinConfirmar}
			<button
				type="button"
				data-foco={focoInicial === 'confirmar' ? true : undefined}
				disabled={procesando}
				onclick={alConfirmar}
				class="{estilo.boton} flex h-9 items-center gap-1.5 rounded-md px-4 text-sm font-medium text-white shadow-sm disabled:opacity-50"
			>
				{#if IconoConfirmar}
					<IconoConfirmar class="h-4 w-4" />
				{/if}
				{procesando && textoProcesando ? textoProcesando : textoConfirmar}
			</button>
		{/if}
	</div>
</Dialogo>
