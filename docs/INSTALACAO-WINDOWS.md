# Instalação no Windows — WMK FenShot Studio

## Requisitos

- Windows 10 ou 11 de 64 bits.
- Git para Windows (somente para clonar o repositório).
- Node.js 22 LTS ou superior.
- Espaço livre recomendado: pelo menos 2 GB para dependências, modelos e builds; reserve espaço adicional para caches.
- Internet na primeira instalação e no primeiro download da Stockfish 19 Full (~95 MiB).

## Instalação

1. Baixe ou clone o repositório.
2. Confirme que o Node.js 22 ou superior está instalado.
3. Execute `INICIAR-WMK-FENSHOT.bat`.

O inicializador instala automaticamente as dependências quando necessário, usando `--workspaces=false`. Isso evita links simbólicos do npm e permite instalar em unidades exFAT. O projeto mantém os Workspaces para desenvolvimento/CI, mas o modo de execução do estúdio não depende deles.

Se preferir instalar manualmente, abra o PowerShell na pasta do projeto e execute:

```powershell
npm install --workspaces=false
Set-Location .\apps\web
npm run dev --workspaces=false
```

Abra o endereço local mostrado no terminal (normalmente `http://localhost:5173`).

## Iniciar depois

Basta executar novamente:

```text
INICIAR-WMK-FENSHOT.bat
```

## Compilar versão de produção

No PowerShell, a partir da pasta raiz do repositório:

```powershell
npm --prefix apps/web run build --workspaces=false
```

Os arquivos compilados ficam em `apps\web\dist`.

## Stockfish 19 Full para navegador

A integração utiliza a build **single-thread** de Stockfish.js 19 Full em WebAssembly. Os arquivos do motor são baixados automaticamente na primeira inicialização e armazenados em `apps\web\public\engine`.

- O download inicial é de aproximadamente 95 MiB.
- Os arquivos são mantidos localmente para evitar novo download nas próximas inicializações.
- A engine Windows instalada em seu computador não é necessária para a análise no navegador.

## Observações

- O reconhecimento de imagens ocorre localmente no navegador.
- Stockfish 19 Full usa WASM single-thread em Web Worker.
- O Vite é um servidor de desenvolvimento. Para publicar na internet, hospede o conteúdo de `apps\web\dist` em um host estático.
