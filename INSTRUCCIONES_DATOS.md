# Guía de edición y actualización de datos

La aplicación mantiene su interfaz y reglas actuales. Los datos se han separado en seis archivos JavaScript para que sea más sencillo mantenerlos. La edición diaria se hace en Google Sheets; el conversor local transforma los CSV descargados en los JS que carga la aplicación.

La guía completa del conversor está en [`GUIA_CONVERSOR.md`](GUIA_CONVERSOR.md).

## Archivos de datos que carga la aplicación

- `datos/clases.js`: clases y atributos.
- `datos/habilidades.js`: habilidades de héroes.
- `datos/equipamiento.js`: armas, armaduras, accesorios, gemas e invocaciones.
- `datos/estados.js`: estados alterados.
- `datos/bestiario.js`: familias, enemigos, jefes y ataques.
- `datos/mundo.js`: configuración, terrenos y misiones.

No se han cambiado los nombres internos de los datos (`DB.classes`, `DB.skills`, `DB.items`, etc.). Los scripts del juego siguen consumiendo la misma estructura.

## Flujo de trabajo

1. Edita las pestañas de Google Sheets.
2. Descarga cada pestaña modificada como CSV y guárdala en `CSV` con el nombre correspondiente.
3. Ejecuta `ACTUALIZAR_DATOS.bat`.
4. Si termina correctamente, copia los seis JS de `SALIDA` a `datos`.
5. Prueba y publica los cambios con GitHub Desktop.

No elimines los CSV que no hayas modificado: el conversor procesa el conjunto completo.

## Edición de misiones

Las misiones se mantienen en `CSV/Misiones.csv` y sus encuentros fijos en `CSV/Encuentros de misión.csv`. Ya no hace falta escribir JSON: una fila representa cada enemigo de un encuentro. Consulta `GUIA_CONVERSOR.md` para ver ejemplos y reglas.

## Restricciones de armas y armaduras

Consulta `GUIA_CONVERSOR.md`: las armas usan la columna `Familia` y las clases indican sus `Familias de armas`; las armaduras usan `Clase de armadura` y cada clase indica `Armaduras permitidas`. Las armaduras Neutras son universales.


## Funciones de la aplicación

- Al abrir la aplicación puedes continuar la última sesión guardada o crear una nueva.
- Una nueva partida permite elegir la misión y la clase inicial de los cuatro héroes. Sustituye la sesión guardada en ese navegador.
- La pestaña Bestiario registra automáticamente los enemigos que se añaden a un combate y muestra sus atributos, afinidades y ataques. El descubrimiento se conserva en ese navegador incluso al iniciar otra partida.
- La antigua pestaña Datos se ha retirado: la edición de contenido se realiza mediante los CSV y `ACTUALIZAR_DATOS.bat`.
