// Estética del mapa: un color por rama, cajas tipo píldora y ramas en codo redondeado.

const RADIO = 10;
const TRONCO = 16; // distancia de la caja al tramo vertical

// Sale horizontal de (x1,y1), dobla en x = tronco y llega horizontal a (x2,y2)
function codo(x1: number, y1: number, x2: number, y2: number, tronco: number): string {
	const lado = x2 > x1 ? 1 : -1;
	const sube = y2 > y1 ? 1 : -1;
	const r = Math.min(RADIO, Math.abs(y2 - y1) / 2);
	if (r < 1) return `M ${x1} ${y1} H ${x2}`;
	return [
		`M ${x1} ${y1} H ${tronco - lado * r}`,
		`Q ${tronco} ${y1} ${tronco} ${y1 + sube * r}`,
		`V ${y2 - sube * r}`,
		`Q ${tronco} ${y2} ${tronco + lado * r} ${y2}`,
		`H ${x2}`
	].join(' ');
}

interface Cajas {
	pT: number;
	pL: number;
	pW: number;
	pH: number;
	cT: number;
	cL: number;
	cW: number;
	cH: number;
	direction: string;
}

// Del centro a las ramas principales
function ramaPrincipal({ pT, pL, pW, pH, cT, cL, cW, cH, direction }: Cajas): string {
	const izquierda = direction === 'lhs';
	const x1 = izquierda ? pL : pL + pW;
	const x2 = izquierda ? cL + cW : cL;
	const tronco = x1 + (izquierda ? -TRONCO : TRONCO);
	return codo(x1, pT + pH / 2, x2, cT + cH / 2, tronco);
}

// Entre una caja y sus hijas. Las cajas traen un margen interno horizontal (--node-gap-x),
// salvo las principales.
function ramaHija(
	this: { container: HTMLElement },
	{ pT, pL, pW, pH, cT, cL, cW, cH, direction, isFirst }: Cajas & { isFirst: boolean | undefined }
): string {
	const margen = parseInt(this.container.style.getPropertyValue('--node-gap-x')) || 30;
	const izquierda = direction === 'lhs';
	const interno = isFirst ? 0 : margen;
	const x1 = izquierda ? pL + interno : pL + pW - interno;
	const x2 = izquierda ? cL + cW - margen : cL + margen;
	const tronco = x1 + (izquierda ? -TRONCO : TRONCO);
	return codo(x1, pT + pH / 2, x2, cT + cH / 2, tronco);
}

// Curva suave, para los temas sin codo
function curva(x1: number, y1: number, x2: number, y2: number): string {
	const medio = (x1 + x2) / 2;
	return `M ${x1} ${y1} C ${medio} ${y1} ${medio} ${y2} ${x2} ${y2}`;
}

function curvaPrincipal({ pT, pL, pW, pH, cT, cL, cW, cH, direction }: Cajas): string {
	const izquierda = direction === 'lhs';
	const x1 = izquierda ? pL : pL + pW;
	const x2 = izquierda ? cL + cW : cL;
	return curva(x1, pT + pH / 2, x2, cT + cH / 2);
}

function curvaHija(
	this: { container: HTMLElement },
	{ pT, pL, pW, pH, cT, cL, cW, cH, direction, isFirst }: Cajas & { isFirst: boolean | undefined }
): string {
	const margen = parseInt(this.container.style.getPropertyValue('--node-gap-x')) || 30;
	const izquierda = direction === 'lhs';
	const interno = isFirst ? 0 : margen;
	const x1 = izquierda ? pL + interno : pL + pW - interno;
	const x2 = izquierda ? cL + cW - margen : cL + margen;
	return curva(x1, pT + pH / 2, x2, cT + cH / 2);
}

const MEDIDAS = {
	'--node-gap-x': '30px',
	'--node-gap-y': '14px',
	'--main-gap-x': '44px',
	'--main-gap-y': '26px',
	'--root-radius': '28px',
	'--main-radius': '999px',
	'--main-bgcolor': '#ffffff',
	'--main-color': '#3d4450',
	'--color': '#3d4450',
	'--bgcolor': '#ffffff',
	'--root-color': '#ffffff',
	'--topic-padding': '4px 6px',
	'--map-padding': '120px'
};

function crear(colores: string[], centro: string, seleccion: string, conCodo: boolean) {
	return {
		name: 'planificacion',
		type: 'light' as const,
		palette: colores,
		cssVar: {
			...MEDIDAS,
			'--root-bgcolor': centro,
			'--root-border-color': centro,
			'--selected': seleccion
		},
		generateMainBranch: conCodo ? ramaPrincipal : curvaPrincipal,
		generateSubBranch: conCodo ? ramaHija : curvaHija
	};
}

// La clave se guarda con cada mapa: si se agrega un tema, sumarlo también al check de la base
export const TEMAS = {
	lila: {
		nombre: 'Lila',
		tema: crear(
			['#c3acf2', '#7fd3d6', '#82c8f7', '#f6bd7e', '#a9d79b', '#f3a3bd'],
			'#c9b4f4',
			'#8b6ee0',
			true
		)
	},
	burbujas: {
		nombre: 'Burbujas',
		tema: crear(
			['#7fd3d6', '#b7d67a', '#c3acf2', '#ffd86b', '#fb8272', '#ffc56b'],
			'#8d949e',
			'#3b82f6',
			false
		)
	},
	oceano: {
		nombre: 'Océano',
		tema: crear(
			['#3b6cf6', '#14a3f5', '#2fd3d6', '#39c77a', '#8fd12b', '#1f8ea8'],
			'#1f4e79',
			'#1f4e79',
			false
		)
	},
	atardecer: {
		nombre: 'Atardecer',
		tema: crear(
			['#f9c22e', '#f79a1f', '#f4511e', '#ef5d8f', '#a773e8', '#c2416b'],
			'#7a3b69',
			'#7a3b69',
			true
		)
	}
};

export type ClaveTema = keyof typeof TEMAS;

export const claveTema = (valor: unknown): ClaveTema =>
	typeof valor === 'string' && Object.hasOwn(TEMAS, valor) ? (valor as ClaveTema) : 'lila';
