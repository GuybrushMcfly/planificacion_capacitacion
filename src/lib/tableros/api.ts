// Pedidos del navegador a /api/tableros. Los mensajes de error ya vienen listos para mostrar

export async function pedir<T = unknown>(url: string, cuerpo?: object): Promise<T> {
	let respuesta: Response;
	try {
		respuesta = await fetch(
			url,
			cuerpo && {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(cuerpo)
			}
		);
	} catch {
		throw new Error('No se pudo conectar. Revisá tu conexión y probá de nuevo.');
	}
	const datos = (await respuesta.json().catch(() => null)) as { message?: string } | null;
	if (respuesta.status === 401) throw new Error('Tu sesión venció. Volvé a ingresar.');
	if (!respuesta.ok) throw new Error(datos?.message ?? 'No se pudo completar la acción.');
	return datos as T;
}
