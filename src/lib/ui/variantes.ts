// Colores e íconos de los avisos (FeedbackModal y ConfirmFeedbackModal)
import { Check, Info, TriangleAlert, X } from '@lucide/svelte';

export const VARIANTES = {
	success: { fondo: 'bg-green-600', boton: 'bg-green-600 hover:bg-green-700', icono: Check },
	error: { fondo: 'bg-red-600', boton: 'bg-red-600 hover:bg-red-700', icono: X },
	info: { fondo: 'bg-blue-600', boton: 'bg-blue-600 hover:bg-blue-700', icono: Info },
	warning: { fondo: 'bg-amber-500', boton: 'bg-amber-500 hover:bg-amber-600', icono: TriangleAlert }
};

export type Variante = keyof typeof VARIANTES;
