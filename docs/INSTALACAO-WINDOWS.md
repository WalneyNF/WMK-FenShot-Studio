# Instalação no Windows — WMK FenShot Studio

## Requisitos

- Windows 10 ou 11 de 64 bits.
- Git para Windows.
- Node.js 22 LTS ou superior (Node 26 também atende). Se estiver instalado em `D:\ONE\nodejs`, use o ajuste de PATH abaixo.
- Espaço livre recomendado: pelo menos 2 GB para dependências, modelos e builds; reserve espaço adicional para caches.
- Internet na primeira instalação e no primeiro download da Stockfish 19 Full (~95 MiB).

## Instalar em D:\Ferramentas

Abra o PowerShell e execute:

```powershell
$env:Path = "D:\ONE\nodejs;$env:Path"
node -v
npm -v
git --version
New-Item -ItemType Directory -Force D:\Ferramentas | Out-Null
Set-Location D:\Ferramentas
git clone --branch wmk/studio-m1-engine --single-branch https://github.com/WalneyNF/WMK-FenShot-Studio.git WMK-FenShot-Studio
Set-Location D:\Ferramentas\WMK-FenShot-Studio
npm ci
npm run dev --workspace web
```

O `npm ci` instala as dependências do monorepo. Ao iniciar o workspace `web`, o `predev` prepara ONNX Runtime/PDF.js e baixa a Stockfish 19 Full para `apps\web\public\engine`.

Abra o endereço local mostrado no terminal (normalmente `http://localhost:5173`).

## Iniciar depois

Execute `D:\Ferramentas\WMK-FenShot-Studio\INICIAR-WMK-FENSHOT.bat`, ou:

```powershell
Set-Location D:\Ferramentas\WMK-FenShot-Studio
npm run dev --workspace web
```

## Compilar versão de produção

```powershell
Set-Location D:\Ferramentas\WMK-FenShot-Studio
npm run build --workspace web
```

Os arquivos compilados ficam em `apps\web\dist`.

## Observações

- O reconhecimento de imagens ocorre localmente no navegador.
- Stockfish 19 Full usa WASM single-thread em Web Worker. O binário de aproximadamente 95 MiB é baixado uma vez e armazenado em `apps\web\public\engine`.
- Não apague `apps\web\public\engine\stockfish-19-single.wasm` se quiser evitar novo download.
- O Vite é um servidor de desenvolvimento. Para publicar na internet, hospede o conteúdo de `apps\web\dist` em um host estático.