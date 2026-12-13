<!-- Alta y edición de un tablero -->
<script lang="ts">
	import { untrack } from 'svelte';
	import Ventana from '#lib/ui/Ventana.svelte';
	import Colores from './Colores.svelte';
	import { COLORES } from './formato.ts';
	import type { DatosTablero, Tablero } from './tipos.ts';

	interface Props {
		tablero?: Tablero;
		guardando: boolean;
		alGuardar: (datos: DatosTablero) => void;
		alCerrar: () => void;
	}

	let { tablero, guardando, alGuardar, alCerrar }: Props = $props();

	// Los campos arrancan con lo que había al abrir
	const inicial = untrack(() => tablero);
	let nombre = $state(inicial?.nombre ?? '');
	let descripcion = $state(inicial?.descripcion ?? '');
	let color = $state(inicial?.color ?? COLORES[0] ?? '#154d71');
	let clave = $state(inicial?.clave ?? '');
</script>

<Ventana titulo={inicial ? 'Editar tablero' : 'Nuevo tablero'} {alCerrar}>
	<form
		class="space-y-4"
		onsubmit={(e) => {
			e.preventDefault();
			alGuardar({ nombre, descripcion, color, clave });
		}}
	>
		<div class="flex gap-3">
			<label class="flex-1">
				<span class="mb-1 block text-xs font-semibold text-slate-500 uppercase">Nombre</span>
				<input
					data-foco
					required
					maxlength="120"
					bind:value={nombre}
					class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
				/>
			</label>
			<label class="w-24">
				<span class="mb-1 block text-xs font-semibold text-slate-500 uppercase">Sigla</span>
				<input
					maxlength="3"
					bind:value={() => clave, (v) => (clave = v.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
					class="w-full rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-bold"
				/>
			</label>
		</div>
		<label class="block">
			<span class="mb-1 block text-xs font-semibold text-slate-500 uppercase">Descripción</span>
			<textarea
				rows="3"
				maxlength="1000"
				bind:value={descripcion}
				class="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm"></textarea>
		</label>
		<Colores bind:valor={color} />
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
				{guardando ? 'Guardando...' : inicial ? 'Guardar' : 'Crear tablero'}
			</button>
		</div>
	</form>
</Ventana>
