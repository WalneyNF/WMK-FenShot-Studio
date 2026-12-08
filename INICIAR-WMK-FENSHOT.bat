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
if not exist "node_modules\.wmk-fenshot-portable-install" goto install_deps
if not exist "node_modules\.bin\vite.cmd" goto install_deps
if not exist "node_modules\onnxruntime-web\package.json" goto install_deps
if not exist "node_modules\pdfjs-dist\package.json" goto install_deps
goto start_app
:install_deps
echo.
echo Preparando dependencias sem npm Workspaces...
echo Este modo evita links simbolicos e e compativel com unidades exFAT.
if exist "node_modules" (
  echo Removendo instalacao parcial anterior...
  rmdir /s /q "node_modules"
  if exist "node_modules" (
    echo ERRO: Nao foi possivel limpar node_modules.
    echo Feche editores e terminais que estejam usando esta pasta.
    pause
    exit /b 1
  )
)
call npm install --workspaces=false --no-audit --no-fund
if errorlevel 1 goto install_error
if not exist "node_modules\.bin\vite.cmd" goto install_verify_error
if not exist "node_modules\onnxruntime-web\package.json" goto install_verify_error
if not exist "node_modules\pdfjs-dist\package.json" goto install_verify_error
if not exist "node_modules\react\package.json" goto install_verify_error
if not exist "node_modules\@kibitzo\lightsquare\package.json" goto install_verify_error
if not exist "node_modules\@vitejs\plugin-react\package.json" goto install_verify_error
if not exist "node_modules\typescript\package.json" goto install_verify_error
type nul > "node_modules\.wmk-fenshot-portable-install"
:start_app
cd /d "%~dp0apps\web"
if errorlevel 1 (
  echo ERRO: Nao foi possivel acessar apps\web.
  pause
  exit /b 1
)
echo.
echo Preparando Stockfish 19 Full e iniciando o estudio...
call npm run dev --workspaces=false
if errorlevel 1 (
  echo.
  echo ERRO: Nao foi possivel iniciar o WMK FenShot Studio.
  pause
  exit /b 1
)
pause
exit /b 0
:install_verify_error
echo.
echo ERRO: O npm terminou, mas faltam dependencias essenciais.
echo A instalacao nao sera ignorada. Consulte as mensagens do npm.
pause
exit /b 1
:install_error
echo.
echo ERRO: A instalacao das dependencias falhou.
echo O aplicativo nao sera iniciado com dependencias incompletas.
pause
exit /b 1
