import type { Nodo } from './arbol.ts';

const caja = (id: string, topic: string, children?: Nodo[], direction?: 0 | 1): Nodo => ({
	id,
	topic,
	children,
	direction
});

export const EJEMPLO: { nodeData: Nodo } = {
	nodeData: caja('raiz', 'Carrera del personal', [
		caja(
			'tramos',
			'Tramos',
			[
				caja('eval', 'Evaluaciones técnicas', [
					caja('ing', 'Ingresantes', [
						caja('ene', '**ENERO**: elaboración de evaluaciones junto con el comité'),
						caja('feb', '**FEBRERO**: instancias de evaluación en el Campus Virtual'),
						caja('may', '**MAYO**: recuperatorio de evaluaciones')
					]),
					caja('his', 'Históricos', [caja('abr', '**ABRIL-MAYO**: evaluación en el aula')])
				]),
				caja('ent', 'Entrevistas', [caja('entm', '**MAYO-JUNIO**: entrevista de los comités')]),
				caja('pos', 'Postulaciones', [caja('posm', '**ENERO-MARZO**: postulación')])
			],
			1
		),
		caja('art', 'Articulación', [caja('art1', 'Con otras áreas')], 0)
	])
};
