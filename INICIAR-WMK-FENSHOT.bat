@echo off
setlocal
cd /d "%~dp0"

if exist "D:\ONE\nodejs\node.exe" set "PATH=D:\ONE\nodejs;%PATH%"

echo ==========================================
echo   WMK FenShot Studio - Inicializador
echo ==========================================

where node >nul 2>nul
if errorlevel 1 (
  echo ERRO: Node.js nao foi encontrado.
  echo Instale Node.js 22 ou superior e execute novamente.
  pause
  exit /b 1
)

node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 (
  echo ERRO: Este projeto requer Node.js 22 ou superior.
  node --version
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo ERRO: npm nao foi encontrado no PATH.
  pause
  exit /b 1
)

if not exist "node_modules\@wmk\fenshot-web\package.json" (
  echo.
  echo Primeira inicializacao: instalando dependencias...
  call npm ci
  if errorlevel 1 goto install_error
)

if not exist "node_modules\.bin\vite.cmd" (
  echo.
  echo Dependencias incompletas: reinstalando...
  call npm ci
  if errorlevel 1 goto install_error
)

cd /d "%~dp0apps\web"
echo.
echo Preparando Stockfish 19 Full e iniciando o estúdio...
call npm run dev
if errorlevel 1 (
  echo.
  echo ERRO: Nao foi possivel iniciar o WMK FenShot Studio.
  pause
  exit /b 1
)
pause
exit /b 0

:install_error
echo.
echo ERRO: A instalacao automatica das dependencias falhou.
echo Verifique a conexao com a internet e consulte o log exibido pelo npm.
pause
exit /b 1
