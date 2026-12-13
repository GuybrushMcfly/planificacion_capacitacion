// Íconos que se pueden poner en una caja. En el mapa se guarda la clave, no el dibujo.
import {
	Calendar,
	CircleCheck,
	CircleHelp,
	Clock,
	Flag,
	Lightbulb,
	Star,
	TriangleAlert,
	Users
} from '@lucide/svelte';

export const ICONOS = {
	estrella: { nombre: 'Destacado', icono: Star },
	bandera: { nombre: 'Hito', icono: Flag },
	listo: { nombre: 'Listo', icono: CircleCheck },
	pendiente: { nombre: 'Pendiente', icono: Clock },
	alerta: { nombre: 'Atención', icono: TriangleAlert },
	duda: { nombre: 'Duda', icono: CircleHelp },
	idea: { nombre: 'Idea', icono: Lightbulb },
	fecha: { nombre: 'Fecha', icono: Calendar },
	equipo: { nombre: 'Equipo', icono: Users }
};
