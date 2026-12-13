<script lang="ts">
	import { Trash2 } from '@lucide/svelte';
	import ConfirmFeedbackModal from '#lib/ui/ConfirmFeedbackModal.svelte';
	import Ventana from '#lib/ui/Ventana.svelte';
	import Colores from './Colores.svelte';
	import type { Etiqueta } from './tipos.ts';

	interface Props {
		etiquetas: Etiqueta[];
		escribir: boolean;
		ocupado: boolean;
		hacer: (cuerpo: object) => Promise<unknown>;
		alCerrar: () => void;
	}

	let { etiquetas, escribir, ocupado, hacer, alCerrar }: Props = $props();

	// Lo corta la base
	const MAXIMO = 20;

	let nombre = $state('');
	let color = $state('#154d71');
	let porEliminar = $state<Etiqueta | null>(null);

	async function crear() {
		if (!nombre.trim()) return;
		if (await hacer({ op: 'etiqueta.crear', nombre, color })) nombre = '';
	}

	async function eliminar() {
		if (!porEliminar) return;
		await hacer({ op: 'etiqueta.eliminar', id: porEliminar.id });
		porEliminar = null;
	}
</script>

<Ventana titulo="Etiquetas del tablero" {alCerrar} lateral ancho="max-w-sm">
	<ul class="space-y-2">
		{#each etiquetas as etiqueta (etiqueta.id)}
			<li class="flex items-center gap-2 text-sm">
				<span class="h-3 w-3 rounded-full" style="background-color: {etiqueta.color ?? '#64748b'}"
				></span>
				<span class="flex-1">{etiqueta.nombre}</span>
				{#if escribir}
					<button
						type="button"
						onclick={() => (porEliminar = etiqueta)}
						aria-label="Eliminar {etiqueta.nombre}"
						class="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
					>
						<Trash2 class="h-4 w-4" />
					</button>
				{/if}
			</li>
		{:else}
			<li class="text-sm text-slate-500">Todavía no hay etiquetas.</li>
		{/each}
	</ul>

	{#if escribir}
		<form
			class="mt-5 space-y-3 border-t border-slate-200 pt-5"
			onsubmit={(e) => {
				e.preventDefault();
				void crear();
			}}
		>
			{#if etiquetas.length >= MAXIMO}
				<p class="text-sm text-amber-700">Máximo {MAXIMO} etiquetas por tablero.</p>
			{:else}
				<label class="block">
					<span class="mb-1 block text-xs font-semibold text-slate-500 uppercase">
						Nueva etiqueta
					</span>
					<input
						maxlength="30"
						bind:value={nombre}
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
					/>
				</label>
				<Colores bind:valor={color} />
				<button
					type="submit"
					disabled={ocupado || !nombre.trim()}
					class="w-full rounded-lg bg-[#3b556e] py-2 text-sm font-semibold text-white disabled:opacity-50"
				>
					Crear etiqueta
				</button>
			{/if}
		</form>
	{/if}
</Ventana>

<ConfirmFeedbackModal
	abierto={porEliminar !== null}
	alCancelar={() => (porEliminar = null)}
	alConfirmar={eliminar}
	variante="error"
	titulo="¿Estás seguro?"
	mensaje="La etiqueta se quita de todas las tareas del tablero. No se puede deshacer."
	destacados={porEliminar ? [porEliminar.nombre] : []}
	textoConfirmar="ELIMINAR"
	deshabilitado={ocupado}
	focoInicial="cancelar"
/>
