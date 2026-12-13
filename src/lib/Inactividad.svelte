<script lang="ts">
	import { onMount } from 'svelte';
	import { CHEQUEO_MS, KEEPALIVE_MS, TIMEOUT_MINUTOS } from '#lib/app.ts';

	// La última actividad se guarda en localStorage para que valga entre pestañas abiertas
	const CLAVE = 'lastActivity';
	const EVENTOS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];

	let ultimaMarca = 0;
	let ultimoPing = Date.now();

	function marcar() {
		const ahora = Date.now();
		// Se limita a una escritura por segundo: mousemove dispara muchísimo
		if (ahora - ultimaMarca < 1000) return;
		ultimaMarca = ahora;
		try {
			localStorage.setItem(CLAVE, String(ahora));
		} catch {
			// sin localStorage solo se pierde el aviso entre pestañas
		}
	}

	function ultimaActividad(): number {
		try {
			return Number(localStorage.getItem(CLAVE)) || ultimaMarca;
		} catch {
			return ultimaMarca;
		}
	}

	async function expirar() {
		await fetch('/logout', { method: 'POST', body: new FormData() }).catch(() => {});
		window.location.href = '/login?expirada=1';
	}

	function chequear() {
		if (Date.now() - ultimaActividad() > TIMEOUT_MINUTOS * 60 * 1000) void expirar();
	}

	async function avisarActividad() {
		// Solo avisa al servidor si hubo actividad desde el último aviso
		if (ultimaActividad() <= ultimoPing) return;
		const res = await fetch('/api/keepalive', { method: 'POST' });
		if (res.status === 401) return expirar();
		if (!res.ok) return;
		ultimoPing = Date.now();
	}

	function alVolverALaPestania() {
		if (document.visibilityState === 'visible') chequear();
	}

	onMount(() => {
		marcar();

		for (const e of EVENTOS) window.addEventListener(e, marcar, { passive: true });
		document.addEventListener('visibilitychange', alVolverALaPestania);

		const chequeo = setInterval(chequear, CHEQUEO_MS);
		const keepalive = setInterval(() => void avisarActividad(), KEEPALIVE_MS);

		return () => {
			for (const e of EVENTOS) window.removeEventListener(e, marcar);
			document.removeEventListener('visibilitychange', alVolverALaPestania);
			clearInterval(chequeo);
			clearInterval(keepalive);
		};
	});
</script>
