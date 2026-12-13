// See https://svelte.dev/docs/kit/types#app.d.ts
import type { FilaMenu } from '#lib/menu.ts';

declare global {
	namespace App {
		interface Locals {
			user: { id: string } | null;
			// Acciones de la persona en esta app
			menu: FilaMenu[];
		}
	}
}

export {};
