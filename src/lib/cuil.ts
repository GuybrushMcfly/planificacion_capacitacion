const PREFIJOS_VALIDOS = ['20', '23', '24', '25', '26', '27', '30', '33', '34'];

// 11 dígitos, prefijo conocido y dígito verificador correcto
export function validarCuil(cuil: string): boolean {
	const limpio = cuil.trim();
	if (!/^\d{11}$/.test(limpio)) return false;
	if (!PREFIJOS_VALIDOS.includes(limpio.slice(0, 2))) return false;

	const serie = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
	const suma = serie.reduce((acc, factor, i) => acc + factor * Number(limpio[i]), 0);
	const resto = suma % 11;
	const verificador = resto === 0 ? 0 : resto === 1 ? 9 : 11 - resto;

	return verificador === Number(limpio[10]);
}
