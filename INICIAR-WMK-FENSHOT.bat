@echo off
setlocal
set "PATH=D:\ONE\nodejs;%PATH%"
cd /d "%~dp0"
echo ==========================================
echo   WMK FenShot Studio - Inicializador
echo ==========================================
where node >nul 2>nul
if errorlevel 1 (
  echo ERRO: Node.js nao encontrado no PATH.
  echo Instale Node.js 22 LTS ou superior e abra novamente.
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo Dependencias nao encontradas. Execute npm ci primeiro.
  pause
  exit /b 1
)
cd apps\web
call npm run dev
pause
