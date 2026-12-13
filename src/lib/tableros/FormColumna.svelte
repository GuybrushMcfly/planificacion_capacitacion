<script lang="ts">
	import { untrack } from 'svelte';
	import Ventana from '#lib/ui/Ventana.svelte';
	import Colores from './Colores.svelte';
	import type { Columna } from './tipos.ts';

	interface Props {
		columna?: Columna;
		guardando: boolean;
		alGuardar: (datos: { nombre: string; color: string; limite: number | null }) => void;
		alCerrar: () => void;
	}

	let { columna, guardando, alGuardar, alCerrar }: Props = $props();

	const inicial = untrack(() => columna);
	let nombre = $state(inicial?.nombre ?? '');
	let color = $state(inicial?.color ?? '#136ac1');
	let limite = $state<number | null>(inicial?.limite ?? null);
</script>

<Ventana titulo={inicial ? 'Editar columna' : 'Nueva columna'} {alCerrar} ancho="max-w-sm">
	<form
		class="space-y-4"
		onsubmit={(e) => {
			e.preventDefault();
			alGuardar({ nombre, color, limite });
		}}
	>
		<label class="block">
			<span class="mb-1 block text-xs font-semibold text-slate-500 uppercase">Nombre</span>
			<input
				data-foco
				required
				maxlength="60"
				bind:value={nombre}
				class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
			/>
		</label>
		<Colores bind:valor={color} />
		<label class="block">
			<span class="mb-1 block text-xs font-semibold text-slate-500 uppercase">
				Límite de tareas (opcional)
			</span>
			<input
				type="number"
				min="1"
				step="1"
				required={inicial?.limite != null}
				bind:value={limite}
				placeholder="Sin límite"
				class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
			/>
			{#if inicial?.limite != null}
				<span class="text-xs text-slate-500">El límite se puede cambiar, pero no quitar.</span>
			{/if}
		</label>
		<div class="flex justify-end gap-2 pt-2">
			<button
				type="button"
				onclick={alCerrar}
				class="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
			>
				Cancelar
			</button>
			<button
				type="submit"
				disabled={guardando || !nombre.trim()}
				class="rounded-lg bg-[#3b556e] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
			>
				{guardando ? 'Guardando...' : inicial ? 'Guardar' : 'Crear columna'}
			</button>
		</div>
	</form>
</Ventana>
