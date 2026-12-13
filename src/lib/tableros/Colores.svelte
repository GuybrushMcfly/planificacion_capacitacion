<script lang="ts">
	import { COLORES } from './formato.ts';

	let { valor = $bindable() }: { valor: string } = $props();
</script>

<fieldset>
	<legend class="mb-2 text-xs font-semibold text-slate-500 uppercase">Color</legend>
	<div class="flex flex-wrap gap-2.5">
		{#each COLORES as color (color)}
			<button
				type="button"
				aria-label="Color {color}"
				aria-pressed={valor === color}
				onclick={() => (valor = color)}
				class="h-7 w-7 rounded-full outline-offset-2 aria-pressed:outline-3"
				style="background-color: {color}; outline-color: {color}"
			></button>
		{/each}
	</div>
</fieldset>
