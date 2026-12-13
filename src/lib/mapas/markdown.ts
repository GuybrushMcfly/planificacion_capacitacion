// Solo negrita (**texto**). Primero se escapa todo: un mapa compartido no puede inyectar HTML.
const ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;'
};

export function negrita(texto: string): string {
	return texto
		.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c)
		.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}
