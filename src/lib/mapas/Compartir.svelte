<script lang="ts">
	import { Trash2, UserPlus, Users } from '@lucide/svelte';
	import { iniciales } from '#lib/tableros/formato.ts';
	import ConfirmFeedbackModal from '#lib/ui/ConfirmFeedbackModal.svelte';
	import Ventana from '#lib/ui/Ventana.svelte';

	interface Props {
		mapaId: string;
		// Solo quien creó el mapa agrega, cambia o quita personas
		propio: boolean;
	}

	interface Persona {
		usuario_id: string;
		nombre: string;
	}
	interface Miembro extends Persona {
		rol: 'dueno' | 'editor' | 'lector';
		yo: boolean;
	}

	let { mapaId, propio }: Props = $props();

	const PERMISOS = { editor: 'Puede editar', lector: 'Solo puede ver' };

	let abierto = $state(false);
	let miembros = $state<Miembro[]>([]);
	let personas = $state<Persona[]>([]);
	let elegida = $state('');
	let permiso = $state<keyof typeof PERMISOS>('editor');
	let ocupado = $state(false);
	let mensaje = $state('');

	const disponibles = $derived(
		personas.filter((p) => !miembros.some((m) => m.usuario_id === p.usuario_id))
	);

	async function pedir(method: string, cuerpo?: object) {
		const res = await fetch(`/api/mapas/${mapaId}/miembros`, {
			method,
			headers: cuerpo ? { 'content-type': 'application/json' } : undefined,
			body: cuerpo ? JSON.stringify(cuerpo) : undefined
		});
		const datos = (await res.json()) as {
			miembros?: Miembro[];
			personas?: Persona[];
			message?: string;
		};
		if (!res.ok) throw new Error(datos.message);
		return datos;
	}

	// Hace el cambio (si hay) y vuelve a leer la lista
	async function actualizar(method?: string, cuerpo?: object) {
		ocupado = true;
		mensaje = '';
		let hecho = true;
		try {
			if (method) await pedir(method, cuerpo);
		} catch (e) {
			hecho = false;
			mensaje = e instanceof Error && e.message ? e.message : 'No se pudo guardar';
		}
		try {
			const datos = await pedir('GET');
			miembros = datos.miembros ?? [];
			personas = datos.personas ?? [];
		} catch {
			mensaje ||= 'No se pudo leer la lista';
		}
		ocupado = false;
		return hecho;
	}

	function abrir() {
		elegida = '';
		abierto = true;
		void actualizar();
	}

	async function agregar() {
		if (!elegida) return;
		await actualizar('PUT', { usuarioId: elegida, rol: permiso });
		elegida = '';
	}

	async function cambiar(miembro: Miembro, campo: HTMLSelectElement) {
		await actualizar('PUT', { usuarioId: miembro.usuario_id, rol: campo.value });
		// Si no se pudo guardar, el campo tiene que volver a mostrar el permiso real
		campo.value = miembros.find((m) => m.usuario_id === miembro.usuario_id)?.rol ?? miembro.rol;
	}

	// Persona a la que se le está por quitar el acceso
	let aQuitar = $state<Miembro | null>(null);

	async function quitar() {
		if (!aQuitar) return;
		if (await actualizar('DELETE', { usuarioId: aQuitar.usuario_id })) aQuitar = null;
	}
</script>

<button
	type="button"
	onclick={abrir}
	class="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700"
>
	<Users class="h-4 w-4" />
	{propio ? 'Compartir' : 'Personas'}
</button>

{#if abierto}
	<Ventana
		titulo={propio ? 'Compartir el mapa' : 'Personas con acceso'}
		alCerrar={() => (abierto = false)}
		ancho="max-w-md"
	>
		{#if propio}
			<div class="mb-4 space-y-2 border-b border-slate-200 pb-5">
				<label class="block">
					<span class="mb-1 block text-xs font-semibold text-slate-500 uppercase">
						Sumar persona
					</span>
					<select
						bind:value={elegida}
						class="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
					>
						<option value="">Elegí una persona</option>
						{#each disponibles as p (p.usuario_id)}
							<option value={p.usuario_id}>{p.nombre}</option>
						{/each}
					</select>
				</label>
				<div class="flex gap-2">
					<select
						bind:value={permiso}
						aria-label="Permiso"
						class="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
					>
						{#each Object.entries(PERMISOS) as [valor, texto] (valor)}
							<option value={valor}>{texto}</option>
						{/each}
					</select>
					<button
						type="button"
						onclick={agregar}
						disabled={!elegida || ocupado}
						class="flex items-center gap-2 rounded-lg bg-[#1f4f66] px-4 text-sm font-semibold text-white disabled:opacity-50"
					>
						<UserPlus class="h-4 w-4" /> Agregar
					</button>
				</div>
				{#if !ocupado && !disponibles.length}
					<p class="text-xs text-slate-500">
						No hay más personas para agregar. Para que alguien aparezca, tiene que tener acceso a
						Mapas mentales (se asigna en SICaP).
					</p>
				{/if}
			</div>
		{/if}

		{#if mensaje}
			<p class="mb-2 text-sm font-medium text-red-700" role="alert">{mensaje}</p>
		{/if}

		<ul class="space-y-3">
			{#each miembros as m (m.usuario_id)}
				<li class="flex items-center gap-3 text-sm">
					<span
						class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1f4f66] text-xs font-bold text-white"
						aria-hidden="true"
					>
						{iniciales(m.nombre)}
					</span>
					<span class="min-w-0 flex-1 wrap-anywhere">{m.nombre}{m.yo ? ' (vos)' : ''}</span>
					{#if m.rol === 'dueno'}
						<span class="text-xs text-slate-500">Creó el mapa</span>
					{:else if propio}
						<select
							value={m.rol}
							disabled={ocupado}
							aria-label="Permiso de {m.nombre}"
							class="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
							onchange={(e) => cambiar(m, e.currentTarget)}
						>
							{#each Object.entries(PERMISOS) as [valor, texto] (valor)}
								<option value={valor}>{texto}</option>
							{/each}
						</select>
						<button
							type="button"
							onclick={() => {
								mensaje = '';
								aQuitar = m;
							}}
							disabled={ocupado}
							aria-label="Quitar a {m.nombre}"
							title="Quitar"
							class="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
						>
							<Trash2 class="h-4 w-4" />
						</button>
					{:else}
						<span class="text-xs text-slate-500">{PERMISOS[m.rol]}</span>
					{/if}
				</li>
			{:else}
				<li class="text-sm text-slate-500">{ocupado ? 'Cargando...' : 'Sin datos'}</li>
			{/each}
		</ul>
	</Ventana>
{/if}

<ConfirmFeedbackModal
	abierto={aQuitar !== null}
	alCancelar={() => (aQuitar = null)}
	alConfirmar={quitar}
	variante="error"
	titulo="Quitar acceso"
	mensaje="%s deja de ver este mapa. Se la puede volver a agregar."
	destacado={aQuitar?.nombre}
	error={mensaje}
	textoConfirmar={ocupado ? 'QUITANDO...' : 'QUITAR ACCESO'}
	deshabilitado={ocupado}
	focoInicial="cancelar"
/>
