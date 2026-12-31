# Cómo crear contenido

Todo se edita en `CSV/`. No toques `datos/` ni `SALIDA/` a mano.

## 1. Qué tocar para cada cosa

| Quiero crear | Dónde |
|---|---|
| Enemigo, semijefe o jefe | `Enemigos.csv`: filas `familia`, `enemigo` y `ataque` (y `Terrenos.csv` si sale en encuentros aleatorios) |
| Lugar de una misión | `Misiones.csv`: fila `nodo` |
| Combate en un lugar | `Misiones.csv`: filas `combate` y columna `Combate` del nodo |
| Misión principal | `Misiones.csv`: filas `mision`, `combate` y `nodo` |
| Secundaria | `Misiones.csv`: fila `mision` (+ `combate` si lucha) y `Desbloquea` en un nodo |

## 2. Nombres que deben coincidir

Se escriben **exactamente igual** (tildes y mayúsculas incluidas).

| Dato | Se define en | Se usa en |
|---|---|---|
| Familia | `Enemigos.csv`, fila `familia` | filas `enemigo` y `ataque`, `combate` de `Misiones.csv`, `Terrenos.csv` |
| ID de misión | `Misiones.csv` · ID (filas `mision`) | `ID misión` de nodos y combates; `Disponible en` |
| ID de encuentro | filas `combate` · ID encuentro | `Combate` del nodo, `Encuentro final`, `ID encuentro` de la secundaria |
| ID de secundaria | `Misiones.csv` · ID | `Desbloquea` del nodo |

## 3. Enemigos y jefes (`Enemigos.csv`)

La columna `Registro` dice qué es cada fila. Cada fila rellena solo sus columnas; el resto se deja vacío. Conviene tener juntas las filas de cada familia.

| Registro | Cuántas | Columnas |
|---|---|---|
| `familia` | 1 | Familia, Máximo, Rango de XP, Comportamiento, Fases por PS |
| `enemigo` | una por rango (1 a 4) | Familia, Rango, Variante, Fase, PS … Inmune, Nº mínimo, Nº máximo |
| `ataque` | las que cubran el d10 | Familia, d10, Ataque … Efecto |

- **Máximo**: tope del grupo.
- **Rango de XP**: vacío = enemigo normal · 2 = semijefe · 3 = jefe · 0 = jefe sin XP.
- **Fase**: `Muy rápida`, `Rápida`, `Normal`, `Lenta`. Varios elementos se separan con `;`.
- **Nº mínimo / máximo**: obligatorios en enemigos normales; en jefes se dejan vacíos.
- **d10**: debe cubrir del 1 al 10 sin huecos ni solapes (`1-4`, `5-7`, `8-9`, `10`).
- **Dados base**: `ATQ`, `MAG`, `Fijos` o `-`.

> El conversor **no avisa** si una familia no tiene ningún ataque: en la batalla saldrá vacía.

### `Terrenos.csv`
Solo para encuentros aleatorios. La familia se añade al JSON con su intervalo de d10: `[["Lobo","1-5"],["Goblin","6-10"]]`. No pongas jefes aquí.

## 4. Encuentros fijos (filas `combate` de `Misiones.csv`)

Una fila por tipo de enemigo. Las filas con el mismo `ID misión` + `ID encuentro` forman un solo combate.

| Columna | Qué poner |
|---|---|
| Registro | `combate` |
| ID misión | la principal (`A`, `B`, `C`) |
| ID encuentro | único dentro de la misión |
| Nombre encuentro y Nota | en la primera fila; en las demás pueden ir vacíos |
| Familia enemiga | una familia de `Enemigos.csv` |
| Rango · Cantidad | rango inicial y número de figuras |
| Rango 2, 3 y 4 desde | casillas en las que sube; las tres o ninguna, y con Rango 1 |

## 5. Misiones (`Misiones.csv`)

`Registro` es `mision`, `nodo` o `combate` (apartado 4).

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

1. `Enemigos.csv`, fila `familia`: `Araña reina`, Máximo `1`, Rango de XP `2`.
2. `Enemigos.csv`: cuatro filas `enemigo` de `Araña reina` (rangos 1 a 4).
3. `Enemigos.csv`: filas `ataque` que cubran el d10.
4. `Misiones.csv`, fila `combate`: misión `A`, encuentro `A03`, `La araña reina`, familia `Araña reina`, rango 1, cantidad 1.
5. `Misiones.csv`, secundaria `A03`: tipo `combate`, ID encuentro `A03`, Objeto `Capa de seda`.
6. `Misiones.csv`, en un nodo: `Desbloquea` = `A03`.

## 7. Publicar

1. Guarda los CSV (UTF-8, mismas cabeceras) y **cierra LibreOffice**, o subirás archivos `.~lock`.
2. Ejecuta `ACTUALIZAR_DATOS.bat` y comprueba «Conversión correcta».
3. Copia los JS de `SALIDA/` a `datos/`.
4. Prueba en local y sube.

Clases, habilidades, equipo y estados: ver `CSV/CREAR O MODIFICAR.txt`.
