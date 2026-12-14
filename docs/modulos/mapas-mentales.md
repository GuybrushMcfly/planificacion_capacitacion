# Módulo Mapas mentales

> Inventario vivo: leerlo antes de trabajar en el módulo y actualizarlo cuando algo cambia. Verificado contra el código y la base el 2026-12-13; lo que no se probó está marcado. El acceso general (ingreso, sesión, menú) está en [CONTEXTO.md](../CONTEXTO.md).

Mapas parecidos a los de MindMeister, que se pueden compartir. El mapa es independiente; el enlace con tareas, cuando existan, es opcional.

---

## 1. Pantallas

| Ruta           | Archivos                                                                           | Acción que exige             | Estado |
| -------------- | ---------------------------------------------------------------------------------- | ---------------------------- | ------ |
| `/mapas`       | `routes/mapas/+page.svelte` y `+page.server.ts`                                    | "Ver mapas"                  | hecha  |
| `/mapas/nuevo` | `routes/mapas/nuevo/`                                                              | "Ver mapas" y "Agregar mapa" | hecha  |
| `/mapas/[id]`  | `routes/mapas/[id]/`, `lib/mapas/{Editor,PanelCaja,Compartir}.svelte`, `enVivo.ts` | "Ver mapas"                  | hecha  |

| Endpoint                   | Qué hace                                  | Acción que exige             |
| -------------------------- | ----------------------------------------- | ---------------------------- |
| `/api/mapas`               | `POST`: crear el mapa                     | "Ver mapas" y "Agregar mapa" |
| `/api/mapas/[id]`          | `PUT`: guardar el mapa                    | "Ver mapas"                  |
| `/api/mapas/[id]/miembros` | `GET`, `PUT`, `DELETE`: accesos del mapa  | "Ver mapas"                  |
| `/api/mapas/[id]/canal`    | `GET`: datos para entrar al canal en vivo | "Ver mapas"                  |

- **Mis mapas:** tarjetas, "Nuevo mapa", buscar, ordenar y eliminar. La miniatura es un dibujo con los colores del tema, no el contenido.
- **Editor:** guardado manual y Ctrl+S; nombre editable (mientras no se le ponga otro, sigue al texto del centro); panel de la caja (color, fondo, borde (2026-12-14), tamaño, íconos, etiquetas, enlace, nota), que se abre con el botón "Formato" ("Detalle" en solo lectura); abrir y cerrar todo; vista de esquema (no muestra íconos, etiquetas ni notas); cuatro temas: Lila, Burbujas, Océano y Atardecer.
- **Mapa nuevo:** se abre sin guardar y se crea recién con "Guardar"; después pasa a `/mapas/[id]`. Mientras no se guarde, salir pregunta siempre, aunque no se haya tocado nada (pedido del dueño, 2026-12-13); un mapa ya guardado pregunta solo si tiene cambios.
- **Compartir:** quien no creó el mapa ve "Personas".
- **En vivo, etapa 1:** iniciales de quien más tiene el mapa abierto y aviso cuando guarda.
- En el menú superior: "Ver mapas" y "Agregar mapa" (`DESTINOS` en `lib/menu.ts`).

---

## 2. Permisos

Mirado en `roles_acciones` el 2026-12-13:

| Acción         | `PLANIFICACION_GESTION` | Qué habilita                                             |
| -------------- | ----------------------- | -------------------------------------------------------- |
| "Ver mapas"    | sí                      | pantallas y API de mapas, y poder ser agregado a un mapa |
| "Agregar mapa" | sí                      | crear mapas (necesita también "Ver mapas")               |

Sobre cada mapa, depende de ser miembro:

| Permiso en el mapa | Ver | Guardar | Compartir | Eliminar |
| ------------------ | --- | ------- | --------- | -------- |
| `dueno` (lo creó)  | sí  | sí      | sí        | sí       |
| `editor`           | sí  | sí      | no        | no       |
| `lector`           | sí  | no      | no        | no       |

Sin "Ver mapas" no hay permiso sobre ningún mapa, aunque la persona siga como miembro.

---

## 3. Datos

`authenticated` solo lee las tablas (según las policies) y `anon` no tiene acceso. Se escribe por funciones.

| Tabla                          | Qué guarda                                             |
| ------------------------------ | ------------------------------------------------------ |
| `planificacion_mapas`          | cada mapa: título, tema, flechas, resúmenes, archivado |
| `planificacion_mapas_miembros` | `dueno`, `editor` o `lector` por mapa                  |
| `planificacion_mapas_nodos`    | una fila por caja, con `padre_id`                      |

Funciones (`SECURITY DEFINER`, sin ejecución para `anon`):

| Función (`planificacion_mapas_...`) | Qué hace                               | Qué pide                                                                  |
| ----------------------------------- | -------------------------------------- | ------------------------------------------------------------------------- |
| `obtener_rol`                       | permiso de quien consulta en un mapa   | "Ver mapas" y ser miembro; si no, devuelve nulo                           |
| `guardar`                           | crear o guardar un mapa completo       | "Ver mapas"; para crear, "Agregar mapa"; para guardar, `dueno` o `editor` |
| `eliminar`                          | archivar                               | `dueno`                                                                   |
| `listar_usuarios`                   | personas activas que se pueden agregar | `dueno`                                                                   |
| `listar_miembros`                   | quiénes tienen acceso                  | ser miembro                                                               |
| `guardar_miembro`                   | agregar o cambiar permiso              | `dueno`; la otra persona, activa y con "Ver mapas"                        |
| `eliminar_miembro`                  | quitar acceso (nunca al `dueno`)       | `dueno`                                                                   |

Policies:

- `planificacion_mapas_select`, `..._miembros_select`, `..._nodos_select`: leer si `obtener_rol` no es nulo.
- `realtime.messages`, canal privado `planificacion_mapa:<id>`: `planificacion_mapas_canal_recibir` y `..._presencia` (miembros), `..._emitir` (`dueno` o `editor`).

Archivos (todos aplicados): `001-mapas.sql` (tablas, policies, funciones principales), `002-mapas-miembros.sql` (compartir), `003-mapas-canal.sql` (en vivo), `004-rol-gestion.sql` (nombre del rol), `005-mapas-acciones.sql` (módulo, acciones y funciones que preguntan por acción).

---

## 4. Reglas y estados

**Estados del mapa:** activo o archivado. Eliminar es archivar (`planificacion_mapas_eliminar`); no se borra nada.

| Regla                                                                 | Dónde se aplica                                                                |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Las rutas de mapas exigen "Ver mapas"                                 | `handle` en `hooks.server.ts`                                                  |
| Crear exige "Agregar mapa"                                            | `routes/mapas/nuevo/+page.server.ts`, `POST /api/mapas` y `guardar` en la base |
| Un mapa nuevo no se escribe en la base hasta guardarlo                | `routes/mapas/nuevo/+page.svelte`                                              |
| "Nuevo mapa" solo con "Agregar mapa"                                  | `puedeAgregar` en `routes/mapas/+page.server.ts`                               |
| Solo quien lo creó ve "eliminar"                                      | `propio` en `routes/mapas/+page.server.ts`; la base lo controla                |
| `lector`: solo lectura                                                | `soloLectura` en `routes/mapas/[id]/+page.server.ts`; la base rechaza guardar  |
| No pisar lo que guardó otra persona                                   | `guardar` en la base compara `modificado_en`                                   |
| Al llegar el aviso, se recarga solo únicamente sin nada a medio hacer | `alGuardado` en `routes/mapas/[id]/+page.svelte`                               |
| El texto de las cajas admite solo negrita; se escapa antes            | `negrita` en `lib/mapas/markdown.ts`                                           |
| Solo se guardan estilos de una lista y enlaces `http` o `https`       | `estiloPermitido` y `enlaceValido` en `lib/mapas/arbol.ts`                     |
| Entre 1 y 2000 cajas; título 200, texto 2000, nota 5000 caracteres    | la base                                                                        |
| Eliminar y quitar acceso se confirman, con foco en Cancelar           | `ConfirmFeedbackModal` en `routes/mapas/+page.svelte` y `Compartir.svelte`     |
| Salir o recargar con cambios sin guardar pregunta antes               | `Editor.svelte` (`beforeNavigate`) y `routes/mapas/[id]/+page.svelte`          |

Solo los mensajes de la base con prefijo `PLANIFICACION: ` llegan al navegador (`fallar` en `lib/server/mapas.ts`).

---

## 5. Errores ya corregidos

| Fecha                | Error                                                       | Causa y cuidado                                                                                                                                                              |
| -------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| antes del 2026-12-13 | No se podía editar ninguna caja                             | Sacarle el foco al contenedor del mapa al tocarlo anula el doble clic. No hacerlo.                                                                                           |
| antes del 2026-12-13 | La primera conexión en vivo fallaba                         | Faltaban particiones de `realtime.messages`; Realtime las creó sola.                                                                                                         |
| 2026-12-13           | El menú superior tiraba un error al moverse el foco         | Los eventos de ventana llegaban antes de que existiera la barra (`MenuSuperior.svelte`).                                                                                     |
| 2026-12-13           | Entrar a "Nuevo mapa" y salir dejaba un mapa vacío guardado | La acción `crear` escribía en la base al hacer clic. Ahora se crea al guardar.                                                                                               |
| 2026-12-14           | El doble clic en una caja abría el panel y no editaba       | El panel se abría con el primer clic y tapaba las cajas de la derecha. Ahora se abre con el botón "Formato"; no volver a abrirlo al seleccionar. Sin probar en el navegador. |
| 2026-12-14           | Con un doble clic a velocidad normal no se editaba          | El límite de 300 ms de la librería. Probado en Edge sin pantalla, con la librería sola (no en la app con sesión).                                                            |

Detalles de la librería que hay que respetar:

- Al cambiar de tema, dibujar las líneas **después** de `await tick()` y llamar `linkDiv()`; si no, quedan corridas.
- `mind-elixir` dibuja el enlace con un emoji y no muestra las notas: `decorar()` en el editor pone íconos de Lucide después de cada dibujo y vuelve a trazar las ramas.
- No tiene cajas sueltas (sin padre).
- Detecta el doble clic sola, solo a menos de 300 ms (Windows permite 500). Por eso el editor escucha además el `dblclick` del navegador (`editarCaja`).
- Alinea el texto a la izquierda; `tema.css` lo centra en todas las cajas. El ancho máximo pasó de 17em a 32em, sin `text-wrap: balance`: un título que se parte solo deja la caja en el ancho máximo y la rama despegada del texto (2026-12-14).
- El token del canal en vivo se guarda hasta que está por vencer: la librería lo pide en cada latido.

---

## 6. Inconsistencias y pendientes

Detectado al revisar el código el 2026-12-13, **sin probar**:

- Un texto de caja de más de 2000 caracteres o una nota de más de 5000 los rechaza la base, y se muestra "Error interno" sin decir por qué.
- No hay cómo ver ni recuperar un mapa eliminado.
- Si quien creó un mapa pierde "Ver mapas", nadie más puede compartirlo ni eliminarlo.
- Una acción que no está `habilitada` se bloquea en la app, pero `tiene_accion` en la base no mira el estado.
- Con "Agregar mapa" y sin "Ver mapas", el ítem del menú aparece activo pero no crea nada.

Lo que falta probar y programar está en [backlog.md](../backlog.md).

**Probado:** en el navegador, con ingreso y datos simulados: panel, abrir y cerrar, esquema, solo lectura, "Mis mapas", editar cajas y nombre, ventana de compartir, avisos en vivo, menú y bloqueos por acción. En la base hay 2 mapas guardados, así que ingresar y crear funcionan. El canal privado sin sesión es rechazado ("Unauthorized").

---

## 7. Checklist al tocar el módulo

- [ ] Un campo nuevo en las cajas: columna en `planificacion_mapas_nodos`, `planificacion_mapas_guardar`, `FilaNodo`, `aFilas` y `aArbol` (`lib/mapas/arbol.ts`) y `PanelCaja.svelte`.
- [ ] Un tema nuevo: `lib/mapas/tema.ts`, `tema.css` y el `check` de `tema` en la base.
- [ ] Un ícono nuevo: `lib/mapas/iconos.ts`.
- [ ] Una pantalla o endpoint nuevo: bajo `/mapas` o `/api/mapas` queda cubierto por "Ver mapas"; si pide otra acción, controlarla en el servidor.
- [ ] Una acción nueva: revisar la propagación del trigger y sumar su destino en `DESTINOS`.
- [ ] Probar como `dueno`, `editor` y `lector`.
- [ ] Actualizar esta ficha, `CONTEXTO.md` y `backlog.md`, y avisar a `sicap-next` si cambian roles, acciones o permisos.

2026-12-14: el modal de compartir pasó a usar `Ventana` (encabezado azul, desplegable de personas a todo el ancho e iniciales en la lista) porque el nombre se veía cortado. Sin probar en el navegador.

2026-12-14: se borró el "Mapa de prueba" (`/mapas/prueba` y `lib/mapas/ejemplo.ts`) por pedido del dueño.

2026-12-14: los colores del panel "Formato" salen del tema del mapa (pedido del dueño). Lo ya pintado no cambia al cambiar de tema, porque se guarda el color de cada caja.

2026-12-14, color por rama (elegido por el dueño): cada rama que sale del centro conserva el color con el que apareció (`fijarColores`; se guarda en `color_rama`) y se cambia en "Formato". Antes dependía de la posición y cambiaba al agregar ramas. Al cambiar de tema pasa al color del mismo lugar. Lo ya dibujado sin color guardado se fija al abrir y queda en la base recién al guardar.

2026-12-14, **Presentar** (pedido del dueño, al estilo MindMeister): botón del editor (`Presentacion.svelte`). Muestra una copia del mapa con todo abierto: entero, tema por tema (cada uno con sus hijos directos, el resto atenuado; derecha y después izquierda) y entero otra vez. Flechas, espacio o clic avanzan; Esc sale. El zoom de cada vista tiene tope de 4 veces; con + y −, la rueda o los botones se ajusta a mano. La primera versión iba por rama y el dueño pidió que fuera por tema, como MindMeister. No modifica el mapa. El dibujo de íconos y colores pasó a `decorar.ts`. Cuidado: `getData()` incluye el tema sin sus funciones de trazo y `init` le da prioridad; hay que borrarlo de la copia (salían las ramas curvas).
