<!--
	Widget de Cloudflare Turnstile ("no soy un robot") para el login.
	Carga el script de Cloudflare una sola vez y dibuja el widget siempre visible (como en Tramos se
	quiere ver la casilla, a diferencia de sicap-next y el portal, que usan "interaction-only").
	Si Cloudflare confía en la visita, la casilla se marca sola; si no, pide el clic.
	onToken recibe el código (o null si venció o falló). Los códigos son de un solo uso:
	después de cada intento de login hay que llamar a reiniciar() (bind:this).
	Mismo comportamiento que components/ui/WidgetTurnstile.tsx de sicap-next.
-->
<script lang="ts" module>
	interface TurnstileApi {
		render: (el: HTMLElement, opciones: Record<string, unknown>) => string;
		reset: (id?: string) => void;
		remove: (id?: string) => void;
	}

	const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
	let cargaScript: Promise<void> | null = null;

	function api(): TurnstileApi | undefined {
		return (window as unknown as { turnstile?: TurnstileApi }).turnstile;
	}

	function cargarScript(): Promise<void> {
		if (api()) return Promise.resolve();
		if (!cargaScript) {
			cargaScript = new Promise((resolve, reject) => {
				const s = document.createElement('script');
				s.src = SCRIPT_SRC;
				s.async = true;
				s.onload = () => resolve();
				s.onerror = () => {
					cargaScript = null;
					reject(new Error('No se pudo cargar Turnstile'));
				};
				document.head.appendChild(s);
			});
		}
		return cargaScript;
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';

	let {
		siteKey,
		onToken,
		onError
	}: {
		siteKey: string;
		onToken: (token: string | null) => void;
		/** No se pudo cargar o mostrar el widget (red, bloqueador de contenido, etc.). */
		onError?: () => void;
	} = $props();

	let contenedor: HTMLDivElement;
	let widgetId: string | null = null;

	export function reiniciar() {
		onToken(null);
		const t = api();
		if (t && widgetId) t.reset(widgetId);
	}

	onMount(() => {
		let cancelado = false;
		cargarScript()
			.then(() => {
				const t = api();
				if (cancelado || !contenedor || !t) return;
				widgetId = t.render(contenedor, {
					sitekey: siteKey,
					theme: 'light',
					language: 'es',
					appearance: 'always',
					size: 'flexible',
					callback: (token: string) => onToken(token),
					'expired-callback': () => onToken(null),
					'error-callback': () => {
						onToken(null);
						onError?.();
					}
				});
			})
			.catch(() => onError?.());

		return () => {
			cancelado = true;
			const t = api();
			if (t && widgetId) t.remove(widgetId);
			widgetId = null;
		};
	});
</script>

<div bind:this={contenedor} class="turnstile visible"></div>

<style>
	/* El iframe de Cloudflare no se puede estilizar por dentro: se recortan las esquinas y se
	   tapa su borde gris con uno igual al de los campos del login de MMUV y Tramos (#8ba6c1, 10px). */
	.turnstile {
		width: 100%;
	}

	.turnstile.visible {
		position: relative;
		margin-bottom: 22px;
		border-radius: 10px;
		overflow: hidden;
		line-height: 0;
	}

	.turnstile.visible::after {
		content: '';
		position: absolute;
		inset: 0;
		border: 2px solid #8ba6c1;
		border-radius: 10px;
		pointer-events: none;
	}

	.turnstile :global(iframe) {
		display: block;
	}

	.turnstile:empty {
		display: none;
	}
</style>
