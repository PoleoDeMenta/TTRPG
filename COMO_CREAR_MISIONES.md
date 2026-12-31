# Cómo crear una misión

Todo está en `CSV/Misiones.csv`. La columna `Registro` dice qué es cada fila:

- `mision` y `nodo`: **qué** pasa y **dónde**.
- `combate`: **contra quién** se lucha (las familias salen de `Enemigos.csv`).

## Códigos

| Empieza por | Qué es | Ejemplo |
|---|---|---|
| Letra sola | misión principal | `A` |
| Letra + número | secundaria | `A01` |
| Letra + E + número | combate | `AE01` |
| Letra + N + número | lugar (nodo) | `AN03` |

## Ejemplo completo: misión A

| Momento | Qué pasa | Dónde se escribe |
|---|---|---|
| Aldea Karik (nodo 5) | Interactuar descubre `A01` y `A03` | fila `AN03`: `Desbloquea` = `A01;A03` |
| Lago Hessa (nodo 7) | Combate contra Nessa, premio y XP | fila `A01`: `Lugar` = `AN02` |
| Juncal (nodo 8) | Recoger objeto, solo si se descubrió | fila `A03`: `Lugar` = `AN05` |
| Corazón de Lumen (nodo 4) | Jefe final | fila `AN04`: `Combate` = `AE02` |

## Paso 1. La misión principal (`Registro` = `mision`)

| Columna | Valor |
|---|---|
| ID · ID misión | `A` · `A` |
| Misión · Tipo | nombre · `principal` |
| Introducción · Descripción · Objetivo | textos (sin Introducción se usa Descripción) |
| Objetos iniciales | texto informativo |
| Límite · Etapas | `23` · `1-9;10-16;17-23` |
| Encuentro final | `AE02` |
| Texto final | ventana al vencer al jefe |

## Paso 2. Los lugares (`Registro` = `nodo`)

Una fila por cada lugar en el que pase algo.

| Columna | Valor |
|---|---|
| ID · ID misión | `AN03` · `A` |
| Nº nodo · Nombre nodo | `5` · `Aldea Karik` |
| Descripción · Objetivo | se leen al desbloquear el lugar |
| Al interactuar | texto de la conversación (opcional) |
| Desbloquea | secundarias que se descubren (`A01;A03`) |
| Combate | solo para combates que no son de una secundaria, como el jefe |

Un lugar sin `Al interactuar`, `Desbloquea` ni `Combate` no tiene botón propio. Si es el `Lugar` de una secundaria, el botón aparece solo cuando esa secundaria está descubierta.

## Paso 3. Las secundarias (`Registro` = `mision`)

| Columna | De combate (`A01`) | De objeto (`A03`) |
|---|---|---|
| ID · ID misión | `A01` · `A01` | `A03` · `A03` |
| Tipo · Disponible en | `secundaria` · `A` | `secundaria` · `A` |
| Tipo secundaria | `combate` | `objeto` |
| Lugar | `AN02` | `AN05` |
| ID encuentro | `AE01` | vacío |
| Objeto (premio) | opcional | obligatorio |
| XP | `5` | `4` |
| Disponible desde · Límite | opcionales | opcionales |

La ventana muestra «Recompensa de misión: objeto · XP». La XP la reciben los héroes en pie. En un combate se suma a la XP de los enemigos. El objeto no se añade solo al héroe: repartidlo en mesa o en la pestaña de equipo.

## Paso 4. Los combates (`Registro` = `combate`)

Una fila por tipo de enemigo. Las filas con el mismo ID forman un combate.

| ID misión | ID encuentro | Nombre | Familia enemiga | Rango | Cantidad |
|---|---|---|---|---|---|
| A | AE01 | Nessa | Serpiente Hessa | 1 | 1 |
| A | AE02 | Ancestro marchito | Árbol marchito | 1 | 1 |
| A | AE02 | Ancestro marchito | Tocón maldito | 1 | 2 |

`Nombre encuentro` y `Nota` se escriben en la primera fila; en las demás pueden ir vacíos. Las columnas `Rango 2, 3 y 4 desde` son las casillas en las que suben de rango.

## En la partida

1. El director pulsa **Desbloquear nodo** cuando los héroes llegan.
2. Bajo el lugar aparecen los botones: **Interactuar** o **Iniciar combate**.
3. Al vencer o recoger el objeto sale la ventana de recompensa.

## Publicar

Guarda los CSV, cierra LibreOffice, ejecuta `ACTUALIZAR_DATOS.bat`, copia los JS de `SALIDA/` a `datos/`, prueba y sube.
