<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import Inactividad from '#lib/Inactividad.svelte';
	import MenuSuperior from '#lib/MenuSuperior.svelte';
	import NovedadesModal from '#lib/ui/NovedadesModal.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" type="image/svg+xml" href="/images/logo-icono.svg" />
</svelte:head>

{#if page.url.pathname === '/login'}
	{@render children()}
{:else}
	<Inactividad />
	<NovedadesModal novedades={data.novedades} />
	<div class="flex h-screen flex-col">
		<MenuSuperior menu={data.menu} usuario={data.usuario} />
		<div class="min-h-0 flex-1 overflow-auto">
			{@render children()}
		</div>
	</div>
{/if}
