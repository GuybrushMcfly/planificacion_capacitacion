<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ChevronDown, User } from '@lucide/svelte';
	import { agrupar, destinoDe, type FilaMenu } from '#lib/menu.ts';

	let { menu, usuario }: { menu: FilaMenu[]; usuario: string } = $props();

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
	class="relative z-50 flex min-h-17 shrink-0 items-center gap-3 border-b-[3px] border-[#f3722c] bg-[#1f4f66] px-4 text-white"
>
	<a href={resolve('/')} class="flex shrink-0 items-center gap-2.5">
		<img class="h-11" src="/images/logo-capacitacion-sin-texto-oscuro.svg" alt="Inicio" />
		<span
			class="hidden text-[10px] leading-tight font-semibold tracking-[0.06em] uppercase xl:block"
		>
			Dirección de Capacitación<br />y Carrera del Personal
		</span>
	</a>
	<nav
		aria-label="Menú principal"
		class="flex flex-1 flex-wrap items-center gap-1 border-l border-white/20 pl-3"
	>
		{#each menus as { modulo, acciones } (modulo)}
			<div class="relative">
				<button
					type="button"
					aria-expanded={abierto === modulo}
					onclick={() => (abierto = abierto === modulo ? null : modulo)}
					onpointerenter={() => abierto && (abierto = modulo)}
					class="flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium hover:bg-white/15 aria-expanded:bg-white/15"
				>
					{modulo}
					<ChevronDown class="h-3.5 w-3.5" />
				</button>
				{#if abierto === modulo}
					<ul
						class="absolute top-full left-0 mt-1 min-w-52 rounded-lg border border-slate-200 bg-white py-1 text-slate-700 shadow-lg"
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
	{#if usuario}
		<span class="hidden items-center gap-1.5 text-xs font-medium whitespace-nowrap md:inline-flex">
			<User class="h-4 w-4 shrink-0 text-[#f9c74f]" />
			{usuario}
		</span>
	{/if}
	<form method="POST" action="/logout" class="shrink-0">
		<button
			type="submit"
			class="cursor-pointer rounded-full bg-[#f9c74f] px-4 py-2 text-[0.78rem] font-bold whitespace-nowrap text-[#173d50] shadow-[0_4px_14px_rgba(249,199,79,0.35)] transition hover:-translate-y-px hover:bg-[#f8bb2a]"
		>
			Cerrar sesión
		</button>
	</form>
</header>
