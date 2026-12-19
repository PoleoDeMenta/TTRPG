# Mantenimiento de datos del JRPG

## Qué contiene cada carpeta

- `CSV`: hojas de datos exportadas desde Google Sheets. Se incluyen los datos actuales del juego como punto de partida.
- `SALIDA`: archivos JavaScript generados por el conversor.
- `COPIAS_SEGURIDAD`: copia de los JS que había en SALIDA antes de la última conversión.
- `datos`: archivos que carga la aplicación publicada.

## Primera configuración

1. Instala Python 3 desde https://www.python.org/downloads/ (en Windows, marca **Add Python to PATH**).
2. Conserva juntas las carpetas y archivos de este proyecto.
3. Abre `ACTUALIZAR_DATOS.bat` con doble clic para comprobar que el conversor funciona.

No hace falta instalar paquetes adicionales.

## Flujo habitual con Google Sheets

1. Importa los CSV de la carpeta `CSV` en pestañas de tu Google Sheets, o copia sus datos a las pestañas equivalentes que ya tengas.
2. Edita los datos. Mantén las cabeceras tal como aparecen en las plantillas: el conversor las reconoce por su nombre.
3. Descarga cada pestaña modificada como **Archivo > Descargar > Valores separados por comas (.csv)**.
4. Guarda los CSV descargados dentro de `CSV`, sustituyendo el archivo de ese mismo nombre. Google Sheets exporta la pestaña activa, así que hay que descargar por separado cada pestaña.
5. Ejecuta `ACTUALIZAR_DATOS.bat`.
6. Si la conversión termina correctamente, revisa los JS de `SALIDA`. Copia los seis archivos a `datos` (sobrescribiendo los anteriores).
7. Prueba la aplicación localmente y después publica los cambios con GitHub Desktop (Commit y Push).

**Importante:** en esta primera versión el conversor procesa el conjunto completo de CSV. No borres un CSV que no hayas editado: déjalo en `CSV` para conservar esos datos.

## Archivos generados

- `clases.js`: clases.
- `habilidades.js`: habilidades de héroes.
- `equipamiento.js`: armas, armaduras, accesorios, gemas e invocaciones.
- `estados.js`: estados alterados.
- `bestiario.js`: familias, enemigos, jefes y mazos de ataques.
- `mundo.js`: configuración, terrenos y misiones.

La aplicación mantiene sus nombres internos (`DB.classes`, `DB.skills`, etc.). Solo cambia la separación de los archivos, no la lógica del juego.

## Cabeceras y campos especiales

- Las cabeceras se escriben en español. No cambies sus nombres sin actualizar el conversor.
- Los identificadores (`ID`) deben ser únicos y estables. No cambies los IDs de equipo ya asignados a héroes.
- En `Clases.csv`, `Fase` se escribe de forma legible: Muy rápida, Rápida, Normal o Lenta. El conversor la transforma a los valores internos 1–4.
- En enemigos, `Fase` se expresa como texto: Muy rápida, Rápida, Normal o Lenta.
- En habilidades, `D.A/D.M` y `D.D/D.R` admiten expresiones como `1+1`; se conservan como texto.
- En equipo, `Tipo` debe ser `Arma`, `Armadura`, `Accesorio`, `Gema` o `Invocación` (también se admiten los valores internos en minúscula).
- El equipo actual aplica automáticamente modificadores de atributos y dados. Las columnas de PS o fase no se ofrecen todavía porque la lógica del juego aún no las aplica.
- En `Terrenos.csv`, la columna `Familias y rangos (JSON)` sigue usando JSON. Las misiones ya no requieren JSON: consulta el apartado «Misiones y encuentros» más abajo.
- En `Configuracion.csv`, `Valor JSON` debe contener un valor JSON válido (por ejemplo `{"1":"max","2":2}` o `{"1":{"1":"1-7","2":"8-10"}}`).

## Misiones y encuentros (sin JSON)

Las misiones se editan en dos archivos para que no tengas que escribir estructuras JSON dentro de una celda.

### `Misiones.csv`

Una fila por misión, con estas columnas:

- `ID`: identificador único y estable (por ejemplo `A`, `B`, `C`).
- `Misión`: nombre que aparece en la aplicación.
- `Límite`: última casilla de la misión.
- `Etapas`: intervalos separados por punto y coma. Ejemplo: `1-9;10-16;17-23`. Déjalo vacío si la misión no utiliza etapas.

### `Encuentros de misión.csv`

Una fila por cada tipo de enemigo que aparece en un encuentro fijo. Columnas:

- `ID misión`: debe coincidir con el ID de `Misiones.csv`.
- `ID encuentro`: identificador del encuentro dentro de esa misión (por ejemplo `A01`, `A02`). Repite el mismo ID para todos los enemigos que formen parte del mismo encuentro.
- `Nombre del encuentro` y `Nota`: repite exactamente ambos textos en todas las filas del mismo encuentro.
- `Familia enemiga`: nombre exacto de una familia de `Familias.csv`.
- `Rango`: número de rango. Déjalo vacío si el rango debe elegirse al iniciar el encuentro.
- `Cantidad`: número de enemigos de esa familia y rango.

Si un encuentro todavía no tiene enemigos definidos, crea una fila con sus datos de encuentro y deja `Familia enemiga`, `Rango` y `Cantidad` vacíos. Para incluir varios tipos de enemigos en un encuentro, añade una fila por cada tipo y repite el ID, nombre y nota del encuentro.

Ejemplo: un jefe acompañado por dos lobos requiere dos filas con el mismo ID de encuentro: una para el jefe y otra para los lobos. Los grupos se guardan automáticamente dentro de la misión al convertir los CSV.

No reutilices un ID de encuentro para otro encuentro de la misma misión. Los IDs de encuentro pueden repetirse en misiones distintas.

## Ataques d10

Todos los ataques deben utilizar d10. La columna `d10` debe cubrir los resultados 1 a 10 con los intervalos que decidas para cada familia. La distribución que ya está presente en los datos actuales usa intervalos como `1-4`, `5-7`, `8-9` y `10`. El conversor comprueba que cada intervalo tenga formato válido, pero no puede decidir el equilibrio del mazo por ti.

## Seguridad y errores

El conversor valida los CSV antes de generar la salida. Si encuentra un error, informa del problema y no escribe una nueva conversión. Revisa el mensaje, corrige el CSV y vuelve a ejecutar el BAT. La copia de seguridad contiene la versión anterior de los JS de `SALIDA`.


## Restricciones de equipamiento por clase

En `Equipamiento.csv` hay dos columnas nuevas:
- `Familia`: se usa en las armas. Valores admitidos: Espada, Lanza, Hacha, Maza, Martillo, Bastón, Daga, Arco, Grimorio, Nudillos y Puño desnudo.
- `Clase de armadura`: se usa en las armaduras. Valores admitidos: Pesada, Ligera o Neutra.

En `Clases.csv` hay dos columnas nuevas:
- `Familias de armas`: familias que puede equipar la clase, separadas por punto y coma (`Espada; Hacha; Lanza`).
- `Armaduras permitidas`: Pesada, Ligera o ambas, separadas por punto y coma. Las armaduras Neutras son universales y las puede equipar cualquier clase.

Los valores no distinguen mayúsculas/minúsculas. Si una clase deja vacía una de sus columnas de restricciones, se interpreta como que no tiene restricción para ese tipo. Los datos iniciales incluyen una distribución orientativa por rama que puedes cambiar en Google Sheets.
