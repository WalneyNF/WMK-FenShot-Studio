# WMK FenShot Studio

**Imagem do tabuleiro para FEN — reconhecimento local, edição e análise.**

Esta é uma versão derivada (*fork*) do projeto original [fenshot](https://github.com/scoriiu/fenshot), desenvolvido por **Kibitzo / SORTINO LABS S.R.L.** O objetivo deste fork é manter os créditos e avisos de licença do projeto original, acrescentando melhorias e integrações sob a identidade WMK.

- **Projeto original:** [scoriiu/fenshot](https://github.com/scoriiu/fenshot)
- **Projeto derivado:** [WalneyNF/WMK-FenShot-Studio](https://github.com/WalneyNF/WMK-FenShot-Studio)
- **Licença do código-base:** MIT — consulte [LICENSE](LICENSE).
- **Manual de instalação Windows:** [docs/INSTALACAO-WINDOWS.md](docs/INSTALACAO-WINDOWS.md).

> O reconhecimento da posição é executado no navegador. A imagem não precisa ser enviada para um servidor para ser processada.

## O que o projeto faz

O FenShot reconhece posições de xadrez a partir de imagens e produz a disposição das peças em notação FEN. Pode ser usado com capturas de tela de partidas, diagramas de livros, puzzles e outras imagens que contenham um tabuleiro.

O projeto original também inclui uma extensão de navegador para ler tabuleiros exibidos em páginas web e importar partidas a partir de listas de lances. Consulte a documentação original e os diretórios correspondentes antes de distribuir esses componentes.

### Recursos da versão WMK

Esta versão derivada está sendo ampliada com:

- **WMK Engine Analysis:** integração planejada/implementada no branch de desenvolvimento com Stockfish 19 Full em WebAssembly, executado em Worker no navegador.
- **Edição de FEN:** edição dos campos de lado a jogar, roques, casa en passant, contador de meio-lances e número do lance.
- **Correção da posição:** possibilidade de ajustar a posição reconhecida antes de analisar ou copiar o FEN.
- **Execução local:** aplicação web que pode ser iniciada no Windows, sem Docker.

A imagem não contém informação suficiente para descobrir, por si só, o lado a jogar, direitos de roque, en passant ou contadores. Esses metadados devem ser confirmados pelo usuário quando não forem conhecidos pelo contexto da partida.

## Como funciona o reconhecimento

O pipeline original combina detecção do tabuleiro, classificação das 64 casas por uma rede neural compacta e resolução da orientação do tabuleiro.

1. **Detecção do tabuleiro:** localiza a região do tabuleiro na imagem.
2. **Classificação das casas:** classifica cada uma das 64 casas usando um modelo ONNX executado no navegador por meio do ONNX Runtime Web.
3. **Verificação de alinhamento:** compara alternativas de alinhamento e seleciona a leitura com melhor confiança.
4. **Orientação:** identifica quando o tabuleiro está apresentado do ponto de vista das pretas e ajusta a orientação.
5. **Confiança:** fornece informações de confiança por casa para ajudar a identificar leituras que precisam de correção.

Para detalhes sobre arquitetura, treinamento, métricas e limitações do reconhecedor, consulte a documentação do [projeto original](https://github.com/scoriiu/fenshot) e os diretórios de código deste repositório.

## Instalação no Windows

Consulte o guia completo: [Instalação em D:\Ferramentas](docs/INSTALACAO-WINDOWS.md).

Resumo dos comandos para PowerShell:

```powershell
# Ajuste para instalações em que o Node.js está em D:\ONE\nodejs
$env:Path = "D:\ONE\nodejs;$env:Path"

New-Item -ItemType Directory -Force D:\Ferramentas | Out-Null
Set-Location D:\Ferramentas

git clone --branch wmk/studio-m1-engine --single-branch https://github.com/WalneyNF/WMK-FenShot-Studio.git WMK-FenShot-Studio
Set-Location D:\Ferramentas\WMK-FenShot-Studio

npm ci
npm run dev --workspace @wmk/fenshot-web
```

O terminal exibirá o endereço local para abrir no navegador (normalmente http://localhost:5173).

Depois de baixar o projeto, execute `INICIAR-WMK-FENSHOT.bat`. O inicializador instala as dependências automaticamente quando necessário e inicia o servidor.

### Stockfish 19 Full para navegador

A integração utiliza a build **single-thread** de Stockfish.js 19 Full em WebAssembly. Os arquivos do motor são obtidos pelo script de preparação do projeto e armazenados localmente em `apps/web/public/engine`. O download inicial é grande (aproximadamente 95 MiB).

A build Stockfish é distribuída sob **GNU GPL v3**. Essa licença se aplica aos arquivos do motor, não substitui a licença MIT do código-base do FenShot. Consulte [apps/web/public/engine/NOTICE.md](apps/web/public/engine/NOTICE.md) e a distribuição original em [nmrugg/stockfish.js](https://github.com/nmrugg/stockfish.js).

## Desenvolvimento

O projeto é um monorepo JavaScript/TypeScript. Os principais diretórios são:

| Caminho | Finalidade |
|---|---|
| `packages/fenshot` | Pacote de reconhecimento, detecção, classificação, composição de FEN e testes |
| `apps/extension` | Extensão de navegador herdada do projeto original |
| `apps/web` | Aplicação web baseada em Vite e React |
| `tools/tile-classifier` | Ferramentas de treinamento e avaliação do classificador |
| `docs` | Documentação e instruções do fork WMK |

Comandos gerais disponíveis no projeto:

```bash
npm install
npm test
npm run build
npm run dev
```

Os comandos específicos podem variar conforme o workspace. Consulte os scripts do `package.json` na raiz e em cada aplicação.

## Créditos e atribuições

### Projeto original

- **fenshot:** projeto original desenvolvido e mantido por [Kibitzo](https://kibitzo.com/) / **SORTINO LABS S.R.L.**. Este repositório é um fork independente e não é apresentado como produto oficial dos autores originais.
- **Detecção de tabuleiro:** trabalho derivado de [Elucidation/tensorflow_chessbot](https://github.com/Elucidation/tensorflow_chessbot), licenciado sob MIT, conforme os créditos do projeto original.
- **Temas e conjuntos de peças usados no treinamento:** incluem recursos do [Lichess](https://github.com/lichess-org/lila) e outras fontes, conforme os avisos e condições de cada recurso.
- **Tabuleiro/editor do projeto original:** [Lightsquare](https://github.com/kibitzo/lightsquare), conforme a atribuição original.
- **Imagens de peças do projeto original/extensão:** Kibitzo chess pieces, © 2026 Danubian Research AG, CC BY 4.0. Consulte o aviso em [apps/extension/src/pieces-svg/NOTICE.md](apps/extension/src/pieces-svg/NOTICE.md).

### Modificações e manutenção deste fork

- **WMK FenShot Studio — modificações, integração e manutenção deste fork:** Walney Moreira Klein.
- **Contato:** walneyk@hotmail.com
- **GitHub:** [WalneyNF](https://github.com/WalneyNF)

Os créditos acima distinguem o trabalho original das alterações feitas neste fork. Os avisos de copyright e licenças dos autores e componentes originais devem ser preservados.

## Licença

O código-base do FenShot é distribuído sob a licença **MIT**. Este fork mantém o arquivo [LICENSE](LICENSE) original, incluindo o aviso de copyright de SORTINO LABS S.R.L.

As contribuições deste fork podem ser distribuídas sob MIT, desde que os avisos de copyright e a licença original sejam mantidos. Componentes de terceiros podem possuir licenças próprias; em especial, Stockfish 19 é GPLv3. Consulte os arquivos `NOTICE.md` e os avisos de cada componente antes de redistribuir binários ou versões modificadas.

## Idioma

Este README foi traduzido para português brasileiro. A documentação original em inglês foi preservada em [README.en.md](README.en.md), para facilitar a comparação e manter o texto de referência do projeto upstream.
