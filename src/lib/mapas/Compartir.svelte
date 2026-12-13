<script lang="ts">
	import { Trash2, UserPlus, Users, X } from '@lucide/svelte';
	import ConfirmFeedbackModal from '#lib/ui/ConfirmFeedbackModal.svelte';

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

	let ventana: HTMLDialogElement;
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
		ventana.showModal();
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

<dialog
	bind:this={ventana}
	class="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl p-5 text-sm text-slate-700 shadow-xl backdrop:bg-slate-900/40"
	aria-labelledby="titulo-compartir"
>
	<div class="mb-4 flex items-center justify-between">
		<h2 id="titulo-compartir" class="text-lg font-semibold text-slate-800">
			{propio ? 'Compartir el mapa' : 'Personas con acceso'}
		</h2>
		<button type="button" onclick={() => ventana.close()} aria-label="Cerrar" class="p-1">
			<X class="h-5 w-5" />
		</button>
	</div>

	{#if propio}
		<div class="mb-4 flex flex-wrap gap-2">
			<select
				bind:value={elegida}
				aria-label="Persona"
				class="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5"
			>
				<option value="">Elegí una persona</option>
				{#each disponibles as p (p.usuario_id)}
					<option value={p.usuario_id}>{p.nombre}</option>
				{/each}
			</select>
			<select
				bind:value={permiso}
				aria-label="Permiso"
				class="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
			>
				{#each Object.entries(PERMISOS) as [valor, texto] (valor)}
					<option value={valor}>{texto}</option>
				{/each}
			</select>
			<button
				type="button"
				onclick={agregar}
				disabled={!elegida || ocupado}
				class="flex items-center gap-2 rounded-lg bg-[#3b556e] px-3 py-1.5 font-semibold text-white disabled:opacity-60"
			>
				<UserPlus class="h-4 w-4" /> Agregar
			</button>
		</div>
		{#if !ocupado && !disponibles.length}
			<p class="mb-3 text-slate-500">
				No hay más personas para agregar. Para que alguien aparezca, tiene que tener acceso a Mapas
				mentales (se asigna en SICaP).
			</p>
		{/if}
	{/if}

	<p class="mb-2 text-red-700" role="alert">{mensaje}</p>

	<ul class="flex max-h-72 flex-col divide-y divide-slate-100 overflow-y-auto">
		{#each miembros as m (m.usuario_id)}
			<li class="flex items-center gap-2 py-2">
				<span class="min-w-0 flex-1 truncate" title={m.nombre}>
					{m.nombre}{m.yo ? ' (vos)' : ''}
				</span>
				{#if m.rol === 'dueno'}
					<span class="text-slate-500">Creó el mapa</span>
				{:else if propio}
					<select
						value={m.rol}
						disabled={ocupado}
						aria-label="Permiso de {m.nombre}"
						class="rounded-lg border border-slate-300 bg-white px-2 py-1"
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
						class="p-1.5 text-slate-500 hover:text-red-600"
					>
						<Trash2 class="h-4 w-4" />
					</button>
				{:else}
					<span class="text-slate-500">{PERMISOS[m.rol]}</span>
				{/if}
			</li>
		{:else}
			<li class="py-2 text-slate-500">{ocupado ? 'Cargando...' : 'Sin datos'}</li>
		{/each}
	</ul>
</dialog>

<ConfirmFeedbackModal
	abierto={aQuitar !== null}
	alCancelar={() => (aQuitar = null)}
	alConfirmar={quitar}
	variante="error"
	titulo="Quitar acceso"
	mensaje="Deja de ver este mapa. Se la puede volver a agregar."
	destacados={aQuitar ? [aQuitar.nombre] : []}
	error={mensaje}
	textoConfirmar={ocupado ? 'QUITANDO...' : 'QUITAR ACCESO'}
	deshabilitado={ocupado}
	focoInicial="cancelar"
/>
