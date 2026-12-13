<!-- Una tarea: alta (no se crea hasta tocar "Crear tarea"), edición o solo lectura -->
<script lang="ts">
	import { beforeNavigate, goto } from '$app/navigation';
	import { Archive, CheckCircle2, Trash2 } from '@lucide/svelte';
	import ConfirmFeedbackModal from '#lib/ui/ConfirmFeedbackModal.svelte';
	import DialogoSalirSinGuardar from '#lib/ui/DialogoSalirSinGuardar.svelte';
	import Ventana from '#lib/ui/Ventana.svelte';
	import { pedir } from './api.ts';
	import { frase, momento, PRIORIDADES } from './formato.ts';
	import type {
		Columna,
		Etiqueta,
		Historial,
		ItemChecklist,
		Miembro,
		Prioridad,
		Tarjeta
	} from './tipos.ts';

	interface Props {
		tableroId: string;
		// Sin tarjeta es un alta en "columnaInicial"
		tarjeta?: Tarjeta;
		columnaInicial: string;
		columnas: Columna[];
		miembros: Miembro[];
		etiquetas: Etiqueta[];
		escribir: boolean;
		ocupado: boolean;
		// Ejecuta una operación del tablero; si falla, avisa y devuelve null
		hacer: (cuerpo: object) => Promise<{ id?: string } | null>;
		alCerrar: () => void;
		alCrear: (id: string) => void;
	}

	let {
		tableroId,
		tarjeta,
		columnaInicial,
		columnas,
		miembros,
		etiquetas,
		escribir,
		ocupado,
		hacer,
		alCerrar,
		alCrear
	}: Props = $props();

	interface Campos {
		titulo: string;
		descripcion: string;
		prioridad: Prioridad;
		fecha: string;
		columna: string;
		asignados: string[];
	}

	const guardado = $derived<Campos>({
		titulo: tarjeta?.titulo ?? '',
		descripcion: tarjeta?.descripcion ?? '',
		prioridad: tarjeta?.prioridad ?? 'baja',
		fecha: tarjeta?.fecha_vencimiento ?? '',
		columna: tarjeta?.columna_id ?? columnaInicial,
		asignados: tarjeta?.asignados ?? []
	});
	// Solo lo que se tocó: lo demás sigue a los datos que llegan
	let tocado = $state<Partial<Campos>>({});
	const campos = $derived<Campos>({ ...guardado, ...tocado });

	const comparable = (valor: string | string[]) =>
		Array.isArray(valor) ? valor.toSorted().join() : valor.trim();
	const cambiados = $derived(
		(Object.keys(tocado) as (keyof Campos)[]).filter(
			(k) => comparable(campos[k]) !== comparable(guardado[k])
		)
	);
	// En un alta, la columna y el resto de los valores de arranque no cuentan
	const sucio = $derived(escribir && cambiados.length > 0);

	// --- Checklist e historial ---

	let checklist = $state<ItemChecklist[]>([]);
	let historial = $state<Historial[]>([]);
	let fallo = $state('');
	let nuevoItem = $state('');

	async function cargar(id: string) {
		try {
			({ checklist, historial } = await pedir<{
				checklist: ItemChecklist[];
				historial: Historial[];
			}>(`/api/tableros/${tableroId}/tarjetas/${id}`));
			fallo = '';
		} catch (error) {
			fallo = (error as Error).message;
		}
	}

	const id = $derived(tarjeta?.id);
	$effect(() => {
		if (id) void cargar(id);
	});

	async function operar(cuerpo: object) {
		const resultado = await hacer(cuerpo);
		if (resultado && id) await cargar(id);
		return resultado;
	}

	async function agregarItem() {
		const texto = nuevoItem.trim();
		if (!texto || !id) return;
		const orden = (checklist.at(-1)?.orden ?? -1) + 1;
		if (await operar({ op: 'item.crear', tarjeta: id, texto, orden })) nuevoItem = '';
	}

	const hechos = $derived(checklist.filter((i) => i.completado).length);

	// --- Guardar ---

	async function guardar() {
		if (!campos.titulo.trim()) return;
		if (!tarjeta) {
			const creada = await hacer({ op: 'tarjeta.crear', ...campos });
			if (creada?.id) {
				tocado = {};
				alCrear(creada.id);
			}
			return;
		}
		if (!cambiados.length) return alCerrar();
		const cambios = Object.fromEntries(cambiados.map((k) => [k, campos[k]]));
		if (await hacer({ op: 'tarjeta.guardar', id: tarjeta.id, ...cambios })) alCerrar();
	}

	// --- Confirmaciones y salida ---

	let porArchivar = $state(false);
	let porBorrar = $state<ItemChecklist | null>(null);
	let salida = $state<(() => void) | null>(null);
	let dejarSalir = false;

	function cerrar() {
		if (sucio) salida = alCerrar;
		else alCerrar();
	}

	beforeNavigate((navegacion) => {
		if (!sucio || dejarSalir) return;
		navegacion.cancel();
		// Al cerrar o recargar, el navegador muestra su propio aviso
		const { to, willUnload } = navegacion;
		if (willUnload || !to) return;
		salida = () => {
			dejarSalir = true;
			// Con "atrás" y "adelante" se repite el movimiento en el historial
			if (navegacion.type === 'popstate' && navegacion.delta) history.go(navegacion.delta);
			// La dirección es la que la navegación frenada ya había resuelto
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			else void goto(to.url);
		};
	});

	async function archivar() {
		if (!tarjeta) return;
		const bien = await hacer({ op: 'tarjeta.archivar', id: tarjeta.id });
		porArchivar = false;
		if (bien) alCerrar();
	}

	async function borrarItem() {
		if (!porBorrar) return;
		await operar({ op: 'item.eliminar', id: porBorrar.id });
		porBorrar = null;
	}

	const rotulo = 'mb-1 block text-xs font-semibold text-slate-500 uppercase';
	const campo =
		'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-50';
</script>

<Ventana
	titulo={!tarjeta ? 'Nueva tarea' : escribir ? 'Tarea' : 'Tarea (solo lectura)'}
	alCerrar={cerrar}
	ancho={tarjeta ? 'max-w-4xl' : 'max-w-lg'}
>
	<div class={tarjeta ? 'grid gap-6 md:grid-cols-[1fr_15rem]' : ''}>
		<div class="space-y-4">
			<label class="block">
				<span class={rotulo}>Título</span>
				<input
					data-foco
					maxlength="200"
					disabled={!escribir}
					value={campos.titulo}
					oninput={(e) => (tocado.titulo = e.currentTarget.value)}
					onkeydown={(e) => e.key === 'Enter' && !ocupado && guardar()}
					class={campo}
				/>
			</label>

			<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
				<label>
					<span class={rotulo}>Columna</span>
					<select
						disabled={!escribir}
						value={campos.columna}
						onchange={(e) => (tocado.columna = e.currentTarget.value)}
						class={campo}
					>
						{#each columnas as columna (columna.id)}
							<option value={columna.id}>{columna.nombre}</option>
						{/each}
					</select>
				</label>
				<label>
					<span class={rotulo}>Prioridad</span>
					<select
						disabled={!escribir}
						value={campos.prioridad}
						onchange={(e) => (tocado.prioridad = e.currentTarget.value as Prioridad)}
						class={campo}
					>
						{#each Object.entries(PRIORIDADES) as [valor, { nombre }] (valor)}
							<option value={valor}>{nombre}</option>
						{/each}
					</select>
				</label>
				<label>
					<span class={rotulo}>Vencimiento</span>
					<input
						type="date"
						disabled={!escribir}
						value={campos.fecha}
						oninput={(e) => (tocado.fecha = e.currentTarget.value)}
						class={campo}
					/>
				</label>
			</div>

			<fieldset>
				<legend class={rotulo}>Asignados</legend>
				<div class="flex flex-wrap gap-2">
					{#each miembros as persona (persona.usuario_id)}
						{@const elegida = campos.asignados.includes(persona.usuario_id)}
						{#if escribir || elegida}
							<button
								type="button"
								disabled={!escribir}
								aria-pressed={elegida}
								onclick={() =>
									(tocado.asignados = elegida
										? campos.asignados.filter((a) => a !== persona.usuario_id)
										: [...campos.asignados, persona.usuario_id])}
								class="rounded-full border border-slate-300 px-3 py-1 text-xs aria-pressed:border-[#3b556e] aria-pressed:bg-[#3b556e] aria-pressed:text-white"
							>
								{persona.nombre}
							</button>
						{/if}
					{/each}
					{#if !escribir && !campos.asignados.length}
						<span class="text-sm text-slate-500">Nadie</span>
					{/if}
				</div>
			</fieldset>

			<label class="block">
				<span class={rotulo}>Descripción</span>
				<textarea
					rows="5"
					maxlength="5000"
					disabled={!escribir}
					value={campos.descripcion}
					oninput={(e) => (tocado.descripcion = e.currentTarget.value)}
					class={campo}></textarea>
			</label>

			{#if tarjeta}
				{#if etiquetas.length || tarjeta.etiqueta}
					<fieldset>
						<legend class={rotulo}>Etiquetas</legend>
						<div class="flex flex-wrap items-center gap-2">
							{#if tarjeta.etiqueta}
								<span class="rounded-full bg-blue-100 px-3 py-1 text-xs">{tarjeta.etiqueta}</span>
							{/if}
							{#each etiquetas as etiqueta (etiqueta.id)}
								{@const puesta = tarjeta.etiquetas.includes(etiqueta.id)}
								{#if escribir || puesta}
									<button
										type="button"
										disabled={!escribir || ocupado}
										aria-pressed={puesta}
										onclick={() =>
											operar({
												op: puesta ? 'etiqueta.quitar' : 'etiqueta.poner',
												tarjeta: tarjeta.id,
												etiqueta: etiqueta.id
											})}
										class="rounded-full border-2 px-3 py-1 text-xs font-semibold"
										style="border-color: {etiqueta.color ?? '#64748b'}; background-color: {puesta
											? `color-mix(in srgb, ${etiqueta.color ?? '#64748b'} 25%, white)`
											: 'white'}"
									>
										{etiqueta.nombre}
										{#if puesta}<CheckCircle2 class="ml-1 inline h-3 w-3" />{/if}
									</button>
								{/if}
							{/each}
						</div>
					</fieldset>
				{/if}

				<fieldset>
					<legend class={rotulo}>
						Checklist {checklist.length ? `(${hechos}/${checklist.length})` : ''}
					</legend>
					<ul class="space-y-1">
						{#each checklist as item (item.id)}
							<li class="flex items-center gap-2">
								<label class="flex flex-1 items-center gap-2 text-sm">
									<input
										type="checkbox"
										disabled={!escribir || ocupado}
										checked={item.completado}
										onchange={() => operar({ op: 'item.marcar', id: item.id })}
									/>
									<span class={item.completado ? 'text-slate-400 line-through' : ''}>
										{item.texto}
									</span>
								</label>
								{#if escribir}
									<button
										type="button"
										onclick={() => (porBorrar = item)}
										aria-label="Eliminar {item.texto}"
										class="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
									>
										<Trash2 class="h-3.5 w-3.5" />
									</button>
								{/if}
							</li>
						{/each}
					</ul>
					{#if escribir}
						<div class="mt-2 flex gap-2">
							<input
								maxlength="300"
								placeholder="Nuevo ítem"
								aria-label="Nuevo ítem del checklist"
								bind:value={nuevoItem}
								onkeydown={(e) => e.key === 'Enter' && !ocupado && agregarItem()}
								class={campo}
							/>
							<button
								type="button"
								disabled={ocupado || !nuevoItem.trim()}
								onclick={agregarItem}
								class="rounded-lg border border-slate-300 px-3 text-sm hover:bg-slate-50 disabled:opacity-50"
							>
								Agregar
							</button>
						</div>
					{/if}
				</fieldset>
			{:else}
				<p class="text-xs text-slate-500">
					El checklist y las etiquetas se agregan después de crear la tarea.
				</p>
			{/if}
		</div>

		{#if tarjeta}
			<aside class="border-slate-200 md:border-l md:pl-5">
				<h3 class={rotulo}>Historial</h3>
				{#if fallo}
					<p role="alert" class="text-sm text-red-700">{fallo}</p>
				{:else if !historial.length}
					<p class="text-xs text-slate-500">Sin actividad registrada</p>
				{:else}
					<ul class="space-y-3">
						{#each historial.slice(0, 10) as movimiento (movimiento.id)}
							<li class="text-xs">
								<span class="font-semibold">{movimiento.nombre}</span>
								{frase(movimiento)}
								<span class="block text-slate-400">{momento(movimiento.creado_en)}</span>
							</li>
						{/each}
					</ul>
				{/if}
			</aside>
		{/if}
	</div>

	{#if escribir}
		<div class="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
			{#if tarjeta}
				{@const completada = tarjeta.estado === 'completada'}
				<button
					type="button"
					disabled={ocupado}
					onclick={() =>
						operar({ op: 'tarjeta.completar', id: tarjeta.id, completada: !completada })}
					class="flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm {completada
						? 'border-green-500 bg-green-50 text-green-700'
						: 'border-slate-300 hover:bg-slate-50'}"
				>
					<CheckCircle2 class="h-4 w-4" />
					{completada ? 'Completada' : 'Completar'}
				</button>
				<button
					type="button"
					onclick={() => (porArchivar = true)}
					class="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
				>
					<Archive class="h-4 w-4" />
					Archivar
				</button>
			{/if}
			<button
				type="button"
				onclick={cerrar}
				class="ml-auto rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
			>
				Cancelar
			</button>
			<button
				type="button"
				disabled={ocupado || !campos.titulo.trim()}
				onclick={guardar}
				class="rounded-lg bg-[#3b556e] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
			>
				{ocupado ? 'Guardando...' : tarjeta ? 'Guardar' : 'Crear tarea'}
			</button>
		</div>
	{/if}
</Ventana>

<ConfirmFeedbackModal
	abierto={porArchivar}
	alCancelar={() => (porArchivar = false)}
	alConfirmar={archivar}
	variante="error"
	titulo="¿Estás seguro?"
	mensaje="Vas a archivar esta tarea para todo el tablero. No se puede recuperar desde la app."
	destacados={tarjeta ? [tarjeta.titulo] : []}
	textoConfirmar="ARCHIVAR"
	deshabilitado={ocupado}
	focoInicial="cancelar"
/>

<ConfirmFeedbackModal
	abierto={porBorrar !== null}
	alCancelar={() => (porBorrar = null)}
	alConfirmar={borrarItem}
	variante="error"
	titulo="¿Estás seguro?"
	mensaje="Vas a eliminar este ítem del checklist. No se puede deshacer."
	destacados={porBorrar ? [porBorrar.texto] : []}
	textoConfirmar="ELIMINAR"
	deshabilitado={ocupado}
	focoInicial="cancelar"
/>

<DialogoSalirSinGuardar
	abierto={salida !== null}
	descripcion="Tenés cambios sin guardar en la tarea. Si salís, se pierden."
	alCancelar={() => (salida = null)}
	alConfirmar={() => {
		const seguir = salida;
		salida = null;
		seguir?.();
	}}
/>
