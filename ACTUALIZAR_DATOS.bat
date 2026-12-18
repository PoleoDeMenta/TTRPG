@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   CONVERSOR DE DATOS - JRPG
echo ============================================
echo.
where py >nul 2>nul
if errorlevel 1 (
  echo No se encuentra Python. Instala Python 3 desde https://www.python.org/downloads/
  echo Durante la instalacion marca la casilla "Add Python to PATH".
  pause
  exit /b 1
)
py crear_kit.py --convertir
if errorlevel 1 (
  echo.
  echo No se han generado los archivos. Corrige los errores indicados.
  pause
  exit /b 1
)
echo.
echo Copia los archivos de SALIDA a la carpeta datos del proyecto cuando quieras actualizar la aplicacion.
echo Se ha guardado una copia anterior en COPIAS_SEGURIDAD.
pause
