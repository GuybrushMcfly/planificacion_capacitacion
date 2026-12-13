<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import { PUBLIC_TURNSTILE_SITE_KEY } from '$app/env/public';
	import WidgetTurnstile from '#lib/WidgetTurnstile.svelte';
	import { validarCuil } from '#lib/cuil.ts';
	import type { ActionData } from './$types';

	// Sin clave pública cargada el recuadro "no soy un robot" no se muestra
	const TURNSTILE_SITE_KEY = PUBLIC_TURNSTILE_SITE_KEY;

	let { form }: { form: ActionData } = $props();

	let loading = $state(false);
	let redirecting = $state(false);
	let cuil = $state('');
	let clientError = $state<string | null>(null);
	let turnstileToken = $state<string | null>(null);
	let turnstileError = $state(false);
	let widgetTurnstile = $state<{ reiniciar: () => void }>();
	const esperandoVerificacion = $derived(
		Boolean(TURNSTILE_SITE_KEY) && !turnstileToken && !turnstileError
	);
	const sesionExpirada = $derived(page.url.searchParams.get('expirada') === '1');

	function usarMensajeRequerido(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		input.setCustomValidity(input.validity.valueMissing ? 'Completá este campo.' : '');
	}

	function limpiarMensajeRequerido(event: Event) {
		(event.currentTarget as HTMLInputElement).setCustomValidity('');
	}
</script>

<svelte:head>
	<title>Ingresar | Planificación</title>
</svelte:head>

{#if redirecting}
	<div class="login-loading">
		<div class="loading-shape loading-shape-1"></div>
		<div class="loading-shape loading-shape-2"></div>
		<div class="loading-inner" aria-live="polite">
			<div class="loading-mark">
				<span class="loading-ripple"></span>
				<span class="loading-ripple loading-ripple-2"></span>
				<span class="loading-orbit"></span>
				<span class="loading-logo">
					<img src="/images/logo-icono.svg" alt="" width="108" height="108" />
				</span>
			</div>
			<p class="loading-text">Ingresando...</p>
		</div>
	</div>
{/if}

<div class="login-page">
	<!-- Panel de marca -->
	<div class="brand-panel">
		<!-- Zona libre arriba del texto: las barras viven y se recortan acá, nunca pasan al texto -->
		<div class="brand-zone" aria-hidden="true">
			<div class="zbars zbars-top"><span></span><span></span><span></span></div>
		</div>

		<div class="brand-content">
			<div class="brand-logo">
				<img class="iso-indec" src="/images/logo-indec-iso-blanco.svg" alt="INDEC" />
			</div>

			<h1 class="brand-title">Planificación</h1>
			<p class="brand-sub">Mapas mentales, tableros y calendarios para organizar el trabajo</p>

			<div class="brand-institutional">
				<p>Dirección de Capacitación y Carrera del Personal</p>
			</div>
		</div>

		<div class="brand-spacer" aria-hidden="true"></div>
	</div>

	<!-- Panel del formulario -->
	<div class="form-panel">
		<div class="shape bars">
			<span></span><span></span><span></span>
		</div>

		<div class="form-card">
			<div class="form-logo">
				<img
					class="logo-app"
					src="/images/logo-capacitacion-y-carrera.svg"
					alt="Capacitación y Carrera INDEC"
				/>
			</div>

			<div class="mobile-login-title">
				<h1>Planificación</h1>
				<p>Mapas mentales, tableros y calendarios</p>
			</div>

			{#if sesionExpirada}
				<div class="alert alert-success">Tu sesión expiró por seguridad. Volvé a ingresar.</div>
			{/if}

			<form
				method="POST"
				use:enhance={({ cancel }) => {
					clientError = null;
					if (!validarCuil(cuil)) {
						clientError = 'El CUIL/CUIT debe tener 11 dígitos válidos.';
						cancel();
						return;
					}
					if (TURNSTILE_SITE_KEY && !turnstileToken) {
						clientError = turnstileError
							? 'No se pudo cargar la verificación de seguridad. Recargá la página.'
							: 'Esperá a que termine la verificación de seguridad.';
						cancel();
						return;
					}
					loading = true;
					redirecting = true;
					return async ({ result, update }) => {
						if (result.type === 'redirect') {
							await tick();
							await new Promise((listo) => setTimeout(listo, 650));
							// El ingreso siempre termina en el inicio. Se vuelve a leer el layout: sin esto
							// el menú y los avisos quedan como antes de entrar
							await goto(resolve('/'), { invalidateAll: true });
							return;
						}
						await update();
						// Cada código de verificación sirve una sola vez: se pide uno nuevo
						widgetTurnstile?.reiniciar();
						loading = false;
						redirecting = false;
					};
				}}
			>
				<div class="field">
					<label for="cuil">CUIL / CUIT</label>
					<input
						id="cuil"
						name="cuil"
						type="text"
						inputmode="numeric"
						maxlength="11"
						bind:value={cuil}
						required
						autocomplete="username"
						oninvalid={usarMensajeRequerido}
						oninput={limpiarMensajeRequerido}
					/>
				</div>

				<div class="field">
					<label for="password">Contraseña</label>
					<input
						id="password"
						name="password"
						type="password"
						required
						autocomplete="current-password"
						oninvalid={usarMensajeRequerido}
						oninput={limpiarMensajeRequerido}
					/>
					{#if clientError}
						<p class="field-error">{clientError}</p>
					{:else if form?.error}
						<p class="field-error">{form.error}</p>
					{/if}
				</div>

				{#if TURNSTILE_SITE_KEY}
					<input type="hidden" name="turnstileToken" value={turnstileToken ?? ''} />
					<!-- eslint-disable @typescript-eslint/no-unsafe-assignment -- ESLint no resuelve el tipo del componente -->
					<WidgetTurnstile
						bind:this={widgetTurnstile}
						siteKey={TURNSTILE_SITE_KEY}
						onToken={(t) => {
							turnstileToken = t;
							if (t) turnstileError = false;
						}}
						onError={() => (turnstileError = true)}
					/>
					<!-- eslint-enable @typescript-eslint/no-unsafe-assignment -->
				{/if}

				<button type="submit" disabled={loading || esperandoVerificacion} class:loading>
					{#if esperandoVerificacion}
						<span class="spinner"></span>
						Verificando...
					{:else if loading}
						<span class="spinner"></span>
						Ingresando...
					{:else}
						Ingresar
					{/if}
				</button>
			</form>
		</div>
	</div>
</div>

<style>
	:global(body) {
		margin: 0;
		padding: 0;
	}

	/* Paleta oficial INDEC (Manual de marca, pág. 33-34) */
	.login-page,
	.login-loading {
		/* unidad que escala con la pantalla: las figuras decorativas se achican en monitores chicos */
		--u: min(1vh, 0.75vw);
		--teal: #5de8dd;
		--peri: #75aadb;
		--navy: #3b556e;
		--navy-deep: #1e2f44;
		--paper: #f7f8fa;
		--sky: #e4eef9;
		--line: #dde5ef;
		--muted: #5f6f84;
		font-family: 'Montserrat', 'Segoe UI', system-ui, sans-serif;
	}

	/* ── Pantalla "Ingresando..." ────────────────────────────── */
	.login-loading {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: flex;
		align-items: center;
		justify-content: center;
		background: linear-gradient(160deg, var(--navy) 0%, var(--navy-deep) 100%);
		overflow: hidden;
	}

	.loading-shape {
		position: absolute;
		border-radius: 18px;
		pointer-events: none;
	}
	.loading-shape-1 {
		width: 380px;
		height: 84px;
		background: var(--teal);
		opacity: 0.22;
		top: 14%;
		right: -90px;
		transform: rotate(-28deg);
	}
	.loading-shape-2 {
		width: 300px;
		height: 70px;
		background: var(--peri);
		opacity: 0.22;
		bottom: 12%;
		left: -80px;
		transform: rotate(22deg);
	}

	.loading-inner {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 24px;
	}

	/* El isologotipo no rota (Manual, pág. 12): pulsa, y el aro gira alrededor */
	/* El ícono va sobre una viñeta blanca (esquinas r = h/7) para que contraste con el fondo */
	/* Versión "oscuro" del ícono (cuadrado blanco): contrasta con el fondo sin viñeta extra */
	.loading-mark {
		position: relative;
		width: 176px;
		height: 176px;
		display: grid;
		place-items: center;
	}
	/* Ondas circulares que se expanden desde el logo, siempre dentro del aro giratorio */
	.loading-ripple {
		position: absolute;
		inset: 28px;
		border: 2px solid rgba(93, 232, 221, 0.75);
		border-radius: 50%;
		animation: ripple 2.2s ease-out infinite;
	}
	.loading-ripple-2 {
		animation-delay: 1.1s;
	}
	/* Aro turquesa con cola que gira alrededor */
	.loading-orbit {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: conic-gradient(
			from 0deg,
			rgba(93, 232, 221, 0) 0%,
			rgba(93, 232, 221, 0.15) 40%,
			#5de8dd 100%
		);
		-webkit-mask: radial-gradient(
			farthest-side,
			transparent calc(100% - 5px),
			#000 calc(100% - 4px)
		);
		mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px));
		animation: spin 1.3s linear infinite;
	}
	.loading-logo {
		position: relative;
		display: grid;
		filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.25));
		animation: pulse 1.6s ease-in-out infinite;
	}

	.loading-text {
		margin: 0;
		color: rgba(255, 255, 255, 0.88);
		font-size: 0.95rem;
		font-weight: 600;
		letter-spacing: 0.04em;
	}

	/* ── Layout split-screen ─────────────────────────────────── */
	.login-page {
		display: flex;
		gap: 12px;
		padding: 12px;
		box-sizing: border-box;
		min-height: 100vh;
		background: #fff;
	}

	.shape {
		position: absolute;
		pointer-events: none;
	}

	/* ── Panel de marca ──────────────────────────────────────── */
	.brand-panel {
		order: 2;
		flex: 0 0 46%;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0 56px;
		background: linear-gradient(160deg, var(--navy) 0%, var(--navy-deep) 100%);
		border-radius: 24px;
		box-shadow:
			0 0 0 1px rgba(255, 255, 255, 0.1) inset,
			0 16px 40px rgba(30, 47, 68, 0.3);
		position: relative;
		overflow: hidden;
		isolation: isolate;
	}

	/* Zona libre arriba del texto: crece con el alto de la pantalla y recorta lo que se salga de
	   ella. Se mete 80px sobre la fila del logo (a la derecha del logo no hay nada) y se recorta
	   el costado izquierdo, así las barras salen de la esquina y nunca llegan al texto. */
	.brand-zone {
		flex: 1 1 0;
		min-height: 96px;
		align-self: stretch;
		margin-inline: -56px;
		margin-bottom: -88px;
		position: relative;
		overflow: hidden;
		clip-path: inset(0 0 0 45%);
		container-type: size;
		pointer-events: none;
	}
	.brand-spacer {
		flex: 1 1 0;
		min-height: 12px;
		margin-top: -88px;
	}

	/* Barras que salen de una esquina y van y vienen: se contraen y se expanden por su diagonal,
	   una detrás de otra */
	.zbars {
		--q: min(118cqh, 48cqw);
		position: absolute;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: calc(var(--q) * 0.055);
		rotate: -28deg;
		top: calc(96cqh - var(--q) * 0.6);
		right: calc(var(--q) * -0.4);
	}
	.zbars span {
		display: block;
		height: calc(var(--q) * 0.16);
		border-radius: 999px;
		--atras: calc(var(--q) * 0.8);
		animation: vaiven 4.2s ease-in-out infinite alternate both;
	}
	.zbars span:nth-child(1) {
		width: calc(var(--q) * 1.1);
		background: var(--peri);
		opacity: 0.5;
		animation-delay: 0s;
	}
	.zbars span:nth-child(2) {
		width: calc(var(--q) * 0.9);
		background: var(--teal);
		opacity: 0.7;
		animation-delay: 0.45s;
	}
	.zbars span:nth-child(3) {
		width: calc(var(--q) * 0.7);
		background: #fff;
		opacity: 0.55;
		animation-delay: 0.9s;
	}

	/* Esquina inferior izquierda del panel del formulario: mismo movimiento hacia el otro lado */
	.bars {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: calc(var(--u) * 2.6);
		rotate: -28deg;
		left: calc(var(--u) * -9);
		bottom: calc(var(--u) * 1.5);
	}
	.bars span {
		display: block;
		height: calc(var(--u) * 8);
		border-radius: 999px;
		--atras: calc(var(--u) * -40);
		animation: vaiven 4.6s ease-in-out infinite alternate both;
	}
	.bars span:nth-child(1) {
		width: calc(var(--u) * 36);
		background: #fff;
		opacity: 0.55;
		animation-delay: 0.9s;
	}
	.bars span:nth-child(2) {
		width: calc(var(--u) * 46);
		background: var(--teal);
		opacity: 0.7;
		animation-delay: 0.45s;
	}
	.bars span:nth-child(3) {
		width: calc(var(--u) * 56);
		background: var(--peri);
		opacity: 0.5;
		animation-delay: 0s;
	}

	.brand-content {
		position: relative;
		z-index: 1;
		width: 100%;
		max-width: 460px;
	}

	.iso-indec {
		display: block;
		height: 134px;
		margin: -28px 0 -28px -50px;
	}

	.logo-app {
		display: block;
		width: 100%;
		height: auto;
	}

	.brand-logo {
		margin-bottom: 36px;
		/* zona de seguridad del isologotipo (Manual, pág. 11) */
		padding: 6px 0;
	}

	.brand-title {
		font-family: 'Montserrat Alternates', 'Montserrat', sans-serif;
		font-size: 40px;
		font-weight: 700;
		color: #fff;
		line-height: 1.12;
		letter-spacing: -0.02em;
		margin: 0 0 16px;
	}

	.brand-sub {
		font-size: 16px;
		font-weight: 500;
		color: var(--teal);
		line-height: 1.6;
		margin: 0 0 44px;
	}

	.brand-institutional {
		padding-top: 22px;
		border-top: 1px solid rgba(255, 255, 255, 0.18);
	}
	.brand-institutional p {
		margin: 0 0 6px;
		font-size: 12px;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.78);
		line-height: 1.5;
	}
	.brand-institutional p:last-child {
		margin-bottom: 0;
	}

	/* ── Panel del formulario ────────────────────────────────── */
	.form-panel {
		order: 1;
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 24px 48px;
		/* Fondo con color de marca: celeste (#75AADB) que vira a turquesa (#5DE8DD) */
		background: linear-gradient(155deg, #c4dbf2 0%, #a9c9ec 48%, #a4e6e6 100%);
		border-radius: 24px;
		box-shadow:
			0 0 0 1px rgba(255, 255, 255, 0.7) inset,
			0 16px 40px rgba(30, 47, 68, 0.22);
		position: relative;
		overflow: hidden;
		isolation: isolate;
	}

	.form-card {
		width: 100%;
		max-width: 440px;
		position: relative;
		z-index: 2;
		background: #fff;
		border: none;
		border-radius: 16px;
		padding: 36px 40px 34px;
		box-shadow:
			0 1px 0 rgba(255, 255, 255, 0.9) inset,
			0 2px 4px rgba(30, 47, 68, 0.08),
			0 12px 24px rgba(30, 47, 68, 0.14),
			0 32px 64px rgba(30, 47, 68, 0.2);
		animation: rise 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) both;
	}

	/* Reborde con un tramo de luz que recorre el contorno (mismo recurso que el login de SICaP).
	   Se anima el ángulo del degradado cónico y una máscara deja solo el aro de 2px. */
	@property --angulo-borde {
		syntax: '<angle>';
		inherits: false;
		initial-value: 0deg;
	}

	.form-card::before {
		content: '';
		position: absolute;
		inset: 0;
		padding: 4px;
		border-radius: inherit;
		pointer-events: none;
		background: conic-gradient(
			from var(--angulo-borde),
			rgba(117, 170, 219, 0.6) 0deg,
			rgba(117, 170, 219, 0.6) 130deg,
			rgba(93, 232, 221, 0.95) 215deg,
			rgba(93, 232, 221, 1) 285deg,
			#3b556e 335deg,
			rgba(117, 170, 219, 0.6) 360deg
		);
		-webkit-mask:
			linear-gradient(#000 0 0) content-box,
			linear-gradient(#000 0 0);
		mask:
			linear-gradient(#000 0 0) content-box,
			linear-gradient(#000 0 0);
		-webkit-mask-composite: xor;
		mask-composite: exclude;
		animation: girar-borde 7s linear infinite;
	}

	@keyframes girar-borde {
		to {
			--angulo-borde: 360deg;
		}
	}

	.form-logo {
		display: flex;
		justify-content: center;
		margin-bottom: 28px;
		padding: 4px 0;
	}

	.mobile-login-title {
		display: none;
	}

	/* ── Alertas ─────────────────────────────────────────────── */
	.alert {
		padding: 10px 14px;
		border-radius: 10px;
		font-size: 0.82rem;
		margin-bottom: 18px;
		line-height: 1.45;
	}

	.alert-success {
		background: rgba(93, 232, 221, 0.2);
		border: 1px solid rgba(19, 156, 139, 0.4);
		color: #0f6b60;
	}

	/* ── Campos ──────────────────────────────────────────────── */
	.field {
		margin-bottom: 18px;
		animation: rise 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) both;
	}
	.field:nth-of-type(1) {
		animation-delay: 0.12s;
	}
	.field:nth-of-type(2) {
		animation-delay: 0.2s;
	}

	.field label {
		display: block;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--navy);
		margin-bottom: 8px;
	}

	.field input {
		width: 100%;
		box-sizing: border-box;
		padding: 12px 16px;
		border-radius: 10px;
		border: 1.5px solid #8ba6c1;
		background: #eef4fb;
		color: var(--navy-deep);
		font-size: 15px;
		font-family: inherit;
		outline: none;
		transition:
			border-color 0.15s,
			box-shadow 0.15s;
	}

	.field input:hover {
		border-color: #5f7f9f;
	}

	.field input:focus {
		border-color: var(--navy);
		background: #fff;
		box-shadow: 0 0 0 4px rgba(93, 232, 221, 0.4);
	}

	.field-error {
		margin: 10px 0 0;
		padding: 10px 12px;
		border: 1px solid #fca5a5;
		border-radius: 8px;
		background: #fef2f2;
		color: #991b1b;
		font-size: 0.85rem;
		font-weight: 500;
		line-height: 1.4;
	}

	/* ── Botón submit ────────────────────────────────────────── */
	button[type='submit'] {
		width: 100%;
		margin-top: 8px;
		padding: 14px;
		background: var(--navy);
		color: #fff;
		border: none;
		border-bottom: 3px solid var(--teal);
		border-radius: 10px;
		font-size: 15px;
		font-weight: 700;
		font-family: inherit;
		letter-spacing: 0.02em;
		cursor: pointer;
		box-shadow: 0 6px 18px rgba(59, 85, 110, 0.3);
		transition:
			transform 0.1s,
			box-shadow 0.1s,
			background 0.15s;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		animation: rise 0.5s 0.28s cubic-bezier(0.2, 0.7, 0.2, 1) both;
	}

	button[type='submit']:hover:not(:disabled) {
		background: var(--navy-deep);
		transform: translateY(-1px);
		box-shadow: 0 10px 24px rgba(30, 47, 68, 0.34);
	}

	button[type='submit']:focus-visible {
		outline: 3px solid var(--teal);
		outline-offset: 3px;
	}

	button[type='submit']:disabled,
	button[type='submit'].loading {
		opacity: 0.7;
		cursor: not-allowed;
	}

	.spinner {
		width: 14px;
		height: 14px;
		border: 2px solid rgba(255, 255, 255, 0.35);
		border-top-color: var(--teal);
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
		flex-shrink: 0;
	}

	/* ── Responsive: mobile stack ────────────────────────────── */
	@media (max-width: 768px) {
		.login-page {
			display: block;
			min-height: 100svh;
			padding: 0;
		}

		.brand-panel {
			display: none;
		}

		.form-panel {
			border-radius: 0;
			box-shadow: none;
			min-height: 100svh;
			padding: max(18px, env(safe-area-inset-top)) 18px max(18px, env(safe-area-inset-bottom));
			box-sizing: border-box;
		}

		/* Mobile: sin animaciones decorativas, solo algunas figuras estáticas */
		.shape,
		.form-card,
		.field,
		button[type='submit'] {
			animation: none !important;
		}

		/* Mobile: fondo limpio, sin figuras decorativas */
		.shape {
			display: none;
		}

		.form-card::before {
			animation: none;
		}

		.form-card {
			max-width: 100%;
			padding: 28px 22px 24px;
		}

		.form-logo {
			margin-bottom: 16px;
		}

		.mobile-login-title {
			display: block;
			margin-bottom: 22px;
			text-align: center;
		}

		.mobile-login-title h1 {
			margin: 0;
			font-family: 'Montserrat Alternates', 'Montserrat', sans-serif;
			color: var(--navy);
			font-size: 1.25rem;
			font-weight: 700;
			line-height: 1.2;
		}

		.mobile-login-title p {
			margin: 6px 0 0;
			color: var(--muted);
			font-size: 0.88rem;
			font-weight: 500;
		}

		.field input {
			min-height: 48px;
			font-size: 16px;
		}

		button[type='submit'] {
			min-height: 50px;
			margin-top: 6px;
		}
	}

	/* ── Animaciones ─────────────────────────────────────────── */
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes pulse {
		50% {
			transform: scale(1.06);
		}
	}

	@keyframes ripple {
		from {
			opacity: 0.9;
			transform: scale(1);
		}
		to {
			opacity: 0;
			transform: scale(1.38);
		}
	}

	/* la barra se esconde en la esquina (--atras) y vuelve a salir */
	@keyframes vaiven {
		from {
			translate: var(--atras) 0;
		}
		to {
			translate: 0 0;
		}
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(14px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		*,
		*::before,
		*::after {
			animation: none !important;
			transition: none !important;
		}
	}
</style>
