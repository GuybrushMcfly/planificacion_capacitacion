<!-- Solo un admin puede cambiar quién participa; el resto ve la lista -->
<script lang="ts">
	import { Trash2 } from '@lucide/svelte';
	import ConfirmFeedbackModal from '#lib/ui/ConfirmFeedbackModal.svelte';
	import Ventana from '#lib/ui/Ventana.svelte';
	import { ROLES } from './formato.ts';
	import type { Miembro, Persona, Rol } from './tipos.ts';

	interface Props {
		miembros: Miembro[];
		// Habilitadas para usar tableros
		personas: Persona[];
		administrar: boolean;
		ocupado: boolean;
		hacer: (cuerpo: object) => Promise<unknown>;
		alCerrar: () => void;
	}

	let { miembros, personas, administrar, ocupado, hacer, alCerrar }: Props = $props();

	let elegida = $state('');
	let rol = $state<Rol>('viewer');
	let porQuitar = $state<Miembro | null>(null);

	const disponibles = $derived(
		personas.filter((p) => !miembros.some((m) => m.usuario_id === p.usuario_id))
	);

	async function agregar() {
		if (!elegida) return;
		if (await hacer({ op: 'miembro.agregar', usuario: elegida, rol })) elegida = '';
	}

	async function quitar() {
		if (!porQuitar) return;
		await hacer({ op: 'miembro.quitar', usuario: porQuitar.usuario_id });
		porQuitar = null;
	}
</script>

<Ventana titulo="Miembros del tablero" {alCerrar} lateral ancho="max-w-sm">
	{#if administrar}
		<div class="mb-5 space-y-2 border-b border-slate-200 pb-5">
			<label class="block">
				<span class="mb-1 block text-xs font-semibold text-slate-500 uppercase">Sumar persona</span>
				<select
					bind:value={elegida}
					class="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
				>
					<option value="">Elegí una persona</option>
					{#each disponibles as persona (persona.usuario_id)}
						<option value={persona.usuario_id}>{persona.nombre}</option>
					{/each}
				</select>
			</label>
			<div class="flex gap-2">
				<select
					bind:value={rol}
					aria-label="Rol en el tablero"
					class="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
				>
					{#each Object.entries(ROLES) as [valor, nombre] (valor)}
						<option value={valor}>{nombre}</option>
					{/each}
				</select>
				<button
					type="button"
					disabled={!elegida || ocupado}
					onclick={agregar}
					class="rounded-lg bg-[#3b556e] px-4 text-sm font-semibold text-white disabled:opacity-50"
				>
					Sumar
				</button>
			</div>
			<p class="text-xs text-slate-500">El Lector mira el tablero sin poder cambiar nada.</p>
		</div>
	{/if}

	<ul class="space-y-2">
		{#each miembros as miembro (miembro.usuario_id)}
			<li class="flex items-center gap-2 text-sm">
				<span class="min-w-0 flex-1 truncate">{miembro.nombre}</span>
				{#if administrar}
					<select
						aria-label="Rol de {miembro.nombre}"
						disabled={ocupado}
						value={miembro.rol}
						onchange={async (e) => {
							const lista = e.currentTarget;
							const bien = await hacer({
								op: 'miembro.rol',
								usuario: miembro.usuario_id,
								rol: lista.value
							});
							if (!bien) lista.value = miembro.rol;
						}}
						class="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
					>
						{#each Object.entries(ROLES) as [valor, nombre] (valor)}
							<option value={valor}>{nombre}</option>
						{/each}
					</select>
					<button
						type="button"
						onclick={() => (porQuitar = miembro)}
						aria-label="Quitar a {miembro.nombre}"
						class="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
					>
						<Trash2 class="h-4 w-4" />
					</button>
				{:else}
					<span class="text-xs text-slate-500">{ROLES[miembro.rol]}</span>
				{/if}
			</li>
		{/each}
	</ul>
</Ventana>

<ConfirmFeedbackModal
	abierto={porQuitar !== null}
	alCancelar={() => (porQuitar = null)}
	alConfirmar={quitar}
	variante="error"
	titulo="¿Estás seguro?"
	mensaje="Deja de ver el tablero."
	destacados={porQuitar ? [porQuitar.nombre] : []}
	textoConfirmar="QUITAR"
	deshabilitado={ocupado}
	focoInicial="cancelar"
/>
