// Fila que devuelve novedades_pendientes
export interface Novedad {
	id: string;
	titulo: string;
	mensaje: string;
	tipo: string;
}

// Formato liviano del mensaje: párrafos separados por una línea en blanco, pasos "1. ", "2. "
// y **negritas**. Se arma con texto, nunca con HTML.
export function bloquesDe(mensaje: string) {
	return mensaje
		.replace(/\n(?=\d+\.\s)/g, '\n\n')
		.split(/\n{2,}/)
		.map((bloque) => {
			const paso = /^(\d+)\.\s+([\s\S]*)$/.exec(bloque);
			const texto = paso?.[2] ?? bloque;
			return {
				paso: paso?.[1],
				partes: texto
					.split(/(\*\*[^*]+\*\*)/g)
					.filter(Boolean)
					.map((t) =>
						t.length > 4 && t.startsWith('**') && t.endsWith('**')
							? { texto: t.slice(2, -2), negrita: true }
							: { texto: t, negrita: false }
					)
			};
		});
}
