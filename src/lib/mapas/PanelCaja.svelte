<script lang="ts">
	import { ExternalLink } from '@lucide/svelte';
	import { enlaceValido, type Nodo } from './arbol.ts';
	import { ICONOS } from './iconos.ts';

	interface Props {
		caja: Nodo;
		soloLectura: boolean;
		alCambiar: (id: string, cambios: Partial<Nodo>) => void;
	}

	let { caja, soloLectura, alCambiar }: Props = $props();

	const COLORES = [
		{ nombre: 'Negro', valor: '#1f2937' },
		{ nombre: 'Blanco', valor: '#ffffff' },
		{ nombre: 'Rojo', valor: '#c0392b' },
		{ nombre: 'Naranja', valor: '#e67e22' },
		{ nombre: 'Verde', valor: '#1e8449' },
		{ nombre: 'Azul', valor: '#1f4e79' },
		{ nombre: 'Violeta', valor: '#6c4bc4' }
	];
	const FONDOS = [
		{ nombre: 'Amarillo', valor: '#fff3b0' },
		{ nombre: 'Verde', valor: '#d5f0d0' },
		{ nombre: 'Celeste', valor: '#d3eafd' },
		{ nombre: 'Lila', valor: '#e6dcfa' },
		{ nombre: 'Rosa', valor: '#fbdce6' },
		{ nombre: 'Gris', valor: '#e5e7eb' },
		{ nombre: 'Azul oscuro', valor: '#3b556e' }
	];
	const TAMANOS = [
		{ nombre: 'Chico', valor: '13px' },
		{ nombre: 'Normal', valor: '' },
		{ nombre: 'Grande', valor: '19px' },
		{ nombre: 'Muy grande', valor: '24px' }
	];

	const etiquetas = $derived((caja.tags ?? []).map((t) => (typeof t === 'string' ? t : t.text)));
	const enlace = $derived(enlaceValido(caja.hyperLink));
	let errorEnlace = $state('');

	// Un valor vacío quita el estilo: la librería solo pisa las claves que recibe
	const estilo = (clave: string, valor: string) =>
		alCambiar(caja.id, { style: { [clave]: valor } });

	function alternarIcono(clave: string) {
		const actuales = caja.icons ?? [];
		alCambiar(caja.id, {
			icons: actuales.includes(clave) ? actuales.filter((i) => i !== clave) : [...actuales, clave]
		});
	}

	function guardarEtiquetas(texto: string) {
		const nuevas = texto
			.split(',')
			.map((t) => t.trim().slice(0, 40))
			.filter(Boolean);
		alCambiar(caja.id, { tags: [...new Set(nuevas)].slice(0, 10) });
	}

	function guardarEnlace(texto: string) {
		let url = texto.trim();
		if (url && !/^[a-z][a-z0-9+.-]*:/i.test(url)) url = `https://${url}`;
		if (url && !enlaceValido(url)) {
			errorEnlace = 'Solo direcciones que empiecen con http o https';
			return;
		}
		errorEnlace = '';
		alCambiar(caja.id, { hyperLink: url || undefined });
	}
</script>

{#snippet muestras(titulo: string, clave: 'color' | 'background', opciones: typeof COLORES)}
	<fieldset>
		<legend class="mb-1 font-semibold">{titulo}</legend>
		<div class="flex flex-wrap items-center gap-1.5">
			{#each opciones as opcion (opcion.valor)}
				<button
					type="button"
					class="h-6 w-6 rounded-full border border-slate-300 aria-pressed:ring-2 aria-pressed:ring-[#3b556e] aria-pressed:ring-offset-1"
					style:background={opcion.valor}
					title={opcion.nombre}
					aria-label="{titulo}: {opcion.nombre}"
					aria-pressed={caja.style?.[clave] === opcion.valor}
					onclick={() => estilo(clave, opcion.valor)}
				></button>
			{/each}
			<button type="button" class="text-xs underline" onclick={() => estilo(clave, '')}>
				Quitar
			</button>
		</div>
	</fieldset>
{/snippet}

<aside
	class="absolute top-3 right-3 bottom-16 flex w-72 flex-col gap-4 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-lg"
	aria-label="Detalle de la caja"
	data-panel
>
	{#if soloLectura}
		{#if etiquetas.length}
			<p><span class="font-semibold">Etiquetas:</span> {etiquetas.join(', ')}</p>
		{/if}
		{#if enlace}
			<!-- Es una dirección externa, no una ruta de la app -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				class="flex items-center gap-2 break-all underline"
				href={enlace}
				target="_blank"
				rel="noopener noreferrer"
			>
				<ExternalLink class="h-4 w-4 shrink-0" />
				{enlace}
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{/if}
		{#if caja.note}
			<p class="whitespace-pre-wrap">{caja.note}</p>
		{/if}
		{#if !etiquetas.length && !enlace && !caja.note}
			<p class="text-slate-500">Esta caja no tiene notas, enlace ni etiquetas.</p>
		{/if}
	{:else}
		{@render muestras('Color del texto', 'color', COLORES)}
		{@render muestras('Fondo', 'background', FONDOS)}

		<label class="flex items-center justify-between gap-2">
			<span class="font-semibold">Tamaño</span>
			<select
				class="rounded-lg border border-slate-300 bg-white px-2 py-1"
				value={caja.style?.fontSize ?? ''}
				onchange={(e) => estilo('fontSize', e.currentTarget.value)}
			>
				{#each TAMANOS as t (t.valor)}
					<option value={t.valor}>{t.nombre}</option>
				{/each}
			</select>
		</label>

		<fieldset>
			<legend class="mb-1 font-semibold">Íconos</legend>
			<div class="flex flex-wrap gap-1">
				{#each Object.entries(ICONOS) as [clave, { nombre, icono: Icono }] (clave)}
					<button
						type="button"
						class="rounded-lg border border-slate-200 p-1.5 aria-pressed:border-[#3b556e] aria-pressed:bg-[#3b556e] aria-pressed:text-white"
						title={nombre}
						aria-label={nombre}
						aria-pressed={caja.icons?.includes(clave) ?? false}
						onclick={() => alternarIcono(clave)}
					>
						<Icono class="h-4 w-4" />
					</button>
				{/each}
			</div>
		</fieldset>

		<label class="flex flex-col gap-1">
			<span class="font-semibold">Etiquetas</span>
			<input
				class="rounded-lg border border-slate-300 px-2 py-1"
				placeholder="Separadas por comas"
				value={etiquetas.join(', ')}
				onchange={(e) => guardarEtiquetas(e.currentTarget.value)}
			/>
		</label>

		<div class="flex flex-col gap-1">
			<label class="flex flex-col gap-1">
				<span class="font-semibold">Enlace</span>
				<input
					class="rounded-lg border border-slate-300 px-2 py-1"
					type="text"
					inputmode="url"
					placeholder="https://"
					value={caja.hyperLink ?? ''}
					onchange={(e) => guardarEnlace(e.currentTarget.value)}
				/>
			</label>
			{#if errorEnlace}
				<p class="text-xs text-red-700" role="alert">{errorEnlace}</p>
			{/if}
			{#if enlace}
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					class="flex items-center gap-1 text-xs underline"
					href={enlace}
					target="_blank"
					rel="noopener noreferrer"
				>
					<ExternalLink class="h-3 w-3" /> Abrir
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{/if}
		</div>

		<label class="flex flex-1 flex-col gap-1">
			<span class="font-semibold">Nota</span>
			<textarea
				class="min-h-24 flex-1 resize-none rounded-lg border border-slate-300 px-2 py-1"
				maxlength="5000"
				value={caja.note ?? ''}
				onchange={(e) => alCambiar(caja.id, { note: e.currentTarget.value.trim() || undefined })}
			></textarea>
		</label>
	{/if}
</aside>
