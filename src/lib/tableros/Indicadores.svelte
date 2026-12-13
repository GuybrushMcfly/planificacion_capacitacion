<script lang="ts">
	let { datos }: { datos: { nombre: string; valor: string | number; alerta?: boolean }[] } =
		$props();
</script>

<dl class="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
	{#each datos as dato (dato.nombre)}
		<div class="flex flex-col-reverse rounded-xl border border-slate-200 bg-white px-4 py-3">
			<dt class="text-xs text-slate-500">{dato.nombre}</dt>
			<dd class="text-2xl font-semibold tabular-nums {dato.alerta ? 'text-red-600' : ''}">
				{dato.valor}
			</dd>
		</div>
	{/each}
</dl>
