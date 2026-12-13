<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ChevronDown, LogOut } from '@lucide/svelte';
	import { agrupar, destinoDe, type FilaMenu } from '#lib/menu.ts';

	let { menu }: { menu: FilaMenu[] } = $props();

	const menus = $derived(agrupar(menu));
	// Módulo desplegado
	let abierto = $state<string | null>(null);
	// El foco puede moverse antes de que la barra exista o después de que se saque
	let barra: HTMLElement | undefined;

	function cerrarSiEsAfuera(e: Event) {
		if (e.target instanceof Node && !barra?.contains(e.target)) abierto = null;
	}

	function alTeclear(e: KeyboardEvent) {
		if (e.key !== 'Escape' || !abierto) return;
		barra?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
		abierto = null;
	}

	afterNavigate(() => {
		abierto = null;
	});

	const ITEM = 'block w-full px-4 py-2 text-left text-sm whitespace-nowrap';
	const ACTIVO = `${ITEM} text-slate-700 hover:bg-slate-100 focus-visible:bg-slate-100`;
</script>

<!-- El mapa frena algunos clics: se escucha al apoyar, en la fase de captura -->
<svelte:window
	onpointerdowncapture={cerrarSiEsAfuera}
	onfocusin={cerrarSiEsAfuera}
	onkeydown={alTeclear}
/>

<header
	bind:this={barra}
	class="relative z-50 flex shrink-0 items-center gap-4 border-b border-slate-200 bg-white px-4 py-1.5"
>
	<a href={resolve('/')} class="shrink-0">
		<img class="h-8" src="/images/logo-capacitacion-y-carrera.svg" alt="Inicio" />
	</a>
	<nav aria-label="Menú principal" class="flex flex-1 flex-wrap items-center gap-1">
		{#each menus as { modulo, acciones } (modulo)}
			<div class="relative">
				<button
					type="button"
					aria-expanded={abierto === modulo}
					onclick={() => (abierto = abierto === modulo ? null : modulo)}
					onpointerenter={() => abierto && (abierto = modulo)}
					class="flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 aria-expanded:bg-slate-100"
				>
					{modulo}
					<ChevronDown class="h-3.5 w-3.5" />
				</button>
				{#if abierto === modulo}
					<ul
						class="absolute top-full left-0 mt-1 min-w-52 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
					>
						{#each acciones as fila (fila.accion_id)}
							{@const destino = destinoDe(fila)}
							<li>
								{#if destino}
									<a class={ACTIVO} href={resolve(destino)} onclick={() => (abierto = null)}>
										{fila.nombre_menu}
									</a>
								{:else}
									<span class="{ITEM} cursor-default text-slate-400" title="Todavía no disponible">
										{fila.nombre_menu}
									</span>
								{/if}
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		{/each}
	</nav>
	<form method="POST" action="/logout" class="shrink-0">
		<button
			type="submit"
			aria-label="Cerrar sesión"
			title="Cerrar sesión"
			class="flex items-center gap-2 text-sm text-slate-600"
		>
			<LogOut class="h-4 w-4" /> <span class="hidden sm:inline">Cerrar sesión</span>
		</button>
	</form>
</header>
