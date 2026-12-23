# Cómo crear contenido

Todo se edita en `CSV/`. No toques `datos/` ni `SALIDA/` a mano.

## 1. Qué tocar para cada cosa

| Quiero crear | Archivos, en este orden |
|---|---|
| Enemigo normal | `Familias` → `Enemigos` → `Ataques enemigos` → `Terrenos` |
| Semijefe o jefe | `Familias` → `Jefes` → `Ataques jefes` → `Encuentros de misión` |
| Lugar de una misión | `Misiones` (fila `nodo`) |
| Combate en un lugar | `Encuentros de misión` → `Misiones` (columna `Combate` del nodo) |
| Misión principal | `Misiones` → `Encuentros de misión` → filas `nodo` → `Mapas` |
| Secundaria | `Misiones` → (`Encuentros de misión` si es de combate) → `Desbloquea` en un nodo |

## 2. Nombres que deben coincidir

Se escriben **exactamente igual** (tildes y mayúsculas incluidas).

| Dato | Se define en | Se usa en |
|---|---|---|
| Familia | `Familias` · Familia | `Enemigos`, `Jefes`, `Ataques…`, `Encuentros de misión`, `Terrenos` |
| ID de misión | `Misiones` · ID (filas `mision`) | `ID misión` de nodos, encuentros y mapas; `Disponible en` |
| ID de encuentro | `Encuentros de misión` · ID encuentro | `Combate` del nodo, `Encuentro final`, `ID encuentro` de la secundaria |
| ID de secundaria | `Misiones` · ID | `Desbloquea` del nodo |

## 3. Enemigos y jefes

### `Familias.csv`
| Columna | Qué poner |
|---|---|
| Familia | nombre único |
| Máximo | tope del grupo |
| Rango de XP | vacío = enemigo normal · 2 = semijefe · 3 = jefe · 0 = jefe sin XP |

### `Enemigos.csv` y `Jefes.csv`
Una fila por rango (1 a 4): Familia, Variante, Rango, Fase (`Muy rápida`, `Rápida`, `Normal`, `Lenta`), PS, ATQ, DEF, MAG, RES, D.ATQ, D.DEF, D.MAG, D.RES, Débil, Resiste, Absorbe, Inmune. Varios elementos se separan con `;`.

Solo `Enemigos.csv`: `Nº mínimo` y `Nº máximo` (obligatorios).

### `Ataques enemigos.csv` y `Ataques jefes.csv`
Una fila por ataque: Familia, d10, Ataque, Tipo, Objetivo y movimiento, Alcance, Dados base (`ATQ`, `MAG`, `Fijos`), Extra R1 a R4, Efecto.

La columna `d10` de cada familia debe cubrir del 1 al 10 sin huecos ni solapes (`1-4`, `5-7`, `8-9`, `10`).

> El conversor **no avisa** si una familia no tiene ningún ataque: en la batalla saldrá vacía.

### `Terrenos.csv`
Solo para encuentros aleatorios. La familia se añade al JSON con su intervalo de d10: `[["Lobo","1-5"],["Goblin","6-10"]]`. No pongas jefes aquí.

## 4. Encuentros fijos (`Encuentros de misión.csv`)

Una fila por tipo de enemigo. Las filas con el mismo `ID misión` + `ID encuentro` forman un solo combate.

| Columna | Qué poner |
|---|---|
| ID misión | la principal (`A`, `B`) |
| ID encuentro | único dentro de la misión |
| Nombre y Nota | idénticos en todas las filas del encuentro |
| Familia enemiga | de `Familias.csv` |
| Rango · Cantidad | rango inicial y número de figuras |
| Rango 2, 3 y 4 desde | casillas en las que sube; las tres o ninguna, y con Rango 1 |

## 5. Misiones (`Misiones.csv`)

`Registro` es `mision` o `nodo`.

### Principal
| Columna | Qué poner |
|---|---|
| ID, ID misión | el mismo, por ejemplo `C` |
| Misión · Tipo | nombre · `principal` |
| Introducción | historia de la pantalla inicial; si está vacía se usa Descripción |
| Descripción · Objetivo | textos de la misión |
| Objetos iniciales | texto libre (solo informa, no los añade a los héroes) |
| Límite · Etapas | `23` · `1-9;10-16;17-23` |
| Encuentro final | ID del encuentro que termina la misión |
| Texto final | ventana al vencer ese encuentro |

### Lugar (nodo)
| Columna | Qué poner |
|---|---|
| ID | único, por ejemplo `CN01` |
| ID misión · Nº nodo · Nombre nodo | misión, número del mapa y nombre |
| Descripción · Objetivo | se ven cuando el director desbloquea el nodo |
| Al interactuar | texto del botón Interactuar |
| Desbloquea | IDs de secundarias, separados por `;` |
| Combate | ID de encuentro; tras interactuar sale **Iniciar combate** |

### Secundaria
| Columna | Qué poner |
|---|---|
| ID, ID misión | el mismo, por ejemplo `A03` |
| Tipo · Disponible en | `secundaria` · principal o principales (`A;B`) |
| Tipo secundaria | `combate` u `objeto` |
| ID encuentro | si es de combate |
| Objeto | recompensa; obligatorio en `objeto`, opcional en `combate` |
| Disponible desde · Límite | casillas del reloj, opcionales |

## 6. Ejemplo: semijefe con recompensa

1. `Familias`: `Araña reina,1,2`
2. `Jefes`: cuatro filas de `Araña reina` (rangos 1 a 4).
3. `Ataques jefes`: ataques que cubran el d10.
4. `Encuentros de misión`: `A,A03,La araña reina,,Araña reina,1,1,,,`
5. `Misiones`, secundaria `A03`: tipo `combate`, ID encuentro `A03`, Objeto `Capa de seda`.
6. `Misiones`, en un nodo: `Desbloquea` = `A03`.

## 7. Publicar

1. Guarda los CSV (UTF-8, mismas cabeceras) y **cierra LibreOffice**, o subirás archivos `.~lock`.
2. Ejecuta `ACTUALIZAR_DATOS.bat` y comprueba «Conversión correcta».
3. Copia los JS de `SALIDA/` a `datos/`.
4. Prueba en local y sube.

Clases, habilidades, equipo y estados: ver `CSV/CREAR O MODIFICAR.txt`.
