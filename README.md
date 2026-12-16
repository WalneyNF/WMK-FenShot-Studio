# WMK FenShot Studio

**Captura de tabuleiros de xadrez para FEN — reconhecimento local, edição e análise.**

Este repositório é um fork independente do projeto [fenshot](https://github.com/scoriiu/fenshot), originalmente desenvolvido por **Kibitzo / SORTINO LABS S.R.L.**. O fork WMK preserva os créditos e avisos de licença do projeto original e acrescenta melhorias, ferramentas e integrações próprias.

- **Projeto original:** [scoriiu/fenshot](https://github.com/scoriiu/fenshot)
- **Fork WMK:** [WalneyNF/WMK-FenShot-Studio](https://github.com/WalneyNF/WMK-FenShot-Studio)
- **Licença do código-base:** MIT — consulte [LICENSE](LICENSE).

> O reconhecimento das peças é executado localmente no navegador. As imagens não precisam ser enviadas a um servidor para serem processadas.

## Visão geral

O FenShot reconhece posições de xadrez a partir de imagens e converte o tabuleiro para a notação **FEN**. É possível usar capturas de tela de partidas, diagramas de livros, puzzles e outras imagens que contenham um tabuleiro.

O projeto original também oferece uma extensão de navegador para reconhecer tabuleiros exibidos em páginas web e importar partidas a partir de listas de lances.

## Recursos do projeto

### Reconhecimento de tabuleiros

- Localização automática da região do tabuleiro na imagem.
- Classificação das 64 casas por uma rede neural compacta.
- Execução do modelo ONNX no navegador com ONNX Runtime Web.
- Identificação da orientação do tabuleiro, inclusive quando aparece pelo lado das pretas.
- Indicadores de confiança para ajudar a localizar casas que precisam de correção.
- Composição e edição da posição em notação FEN.

### Ferramentas WMK

O fork está sendo ampliado com ferramentas para captura, acompanhamento e estudo de partidas:

- **Monitor de partidas:** captura posições sucessivas exibidas no navegador e reconstrói o tabuleiro em um painel próprio.
- **Destaque do último lance:** marcação rosa da origem e do destino, com seta indicativa.
- **Análise com Stockfish 19:** sugestão de melhor lance e linhas alternativas, executadas localmente no navegador.
- **Camadas de análise:** visualização por cores para diferenciar melhor lance, alternativas e resposta prevista na principal variante.
- **Estudo da posição:** utilização da FEN reconhecida para analisar e comparar decisões.

A disponibilidade desses recursos depende da versão/branch do projeto que estiver sendo utilizada. Consulte o código e as instruções dessa versão antes de distribuir ou instalar.

**Importante:** uma imagem isolada não informa todos os campos de uma FEN. O lado a jogar, os direitos de roque, a possibilidade de en passant e os contadores podem depender do histórico da partida. Confira esses dados antes de confiar na análise da engine.

## Como funciona o reconhecimento

O pipeline combina detecção do tabuleiro, classificação das casas por uma rede neural e resolução da orientação:

1. **Detecção do tabuleiro:** localiza a região do tabuleiro na imagem.
2. **Classificação das casas:** classifica cada uma das 64 casas com um modelo ONNX executado no navegador.
3. **Verificação de alinhamento:** compara alternativas de alinhamento e utiliza a leitura com melhor confiança.
4. **Orientação:** identifica quando o tabuleiro está apresentado do ponto de vista das pretas e ajusta a leitura.
5. **Confiança:** fornece informações por casa para ajudar a identificar leituras que precisam de revisão.

O reconhecimento visual pode cometer erros, especialmente em imagens pequenas, desfocadas, parcialmente encobertas ou com temas de baixo contraste. Sempre confira a posição reconstruída.

## Instalação e execução

Este é um monorepositório JavaScript/TypeScript. Os comandos e requisitos podem variar conforme a aplicação e a branch:

```bash
npm install
npm test
npm run build
npm run dev
```

Consulte os scripts dos arquivos `package.json` na raiz e nas aplicações para identificar os comandos disponíveis na versão utilizada. No Windows, o fork também possui inicializadores e instruções específicas em suas branches de desenvolvimento, quando presentes.

## Estrutura do repositório

| Caminho | Finalidade |
|---|---|
| `packages/fenshot` | Biblioteca de reconhecimento, detecção, classificação e composição de FEN |
| `apps/extension` | Extensão de navegador |
| `apps/web` | Aplicação web de demonstração |
| `tools/tile-classifier` | Ferramentas de treinamento e avaliação do classificador |

Nem todos os componentes estão necessariamente disponíveis em todas as branches.

## Análise e aprendizado de xadrez

A proposta do WMK FenShot Studio é evoluir de um conversor de imagens para uma ferramenta de estudo. Além de mostrar uma recomendação do Stockfish, o objetivo é ajudar o jogador a compreender o motivo dos lances, reconhecer ameaças e comparar suas decisões com alternativas.

Entre as evoluções planejadas estão:

- Comparação entre o lance realizado e a melhor linha encontrada pela engine.
- Explicações de imprecisões, erros, peças ameaçadas e oportunidades táticas.
- Reconhecimento de aberturas e defesas, com explicações dos princípios envolvidos.
- Exercícios de padrões táticos e mates básicos, incluindo o Mate do Pastor.
- Caderno de estudos com anotações associadas às partidas e posições.

Esses itens representam objetivos de evolução e não devem ser confundidos com funcionalidades já concluídas.

## Créditos e atribuições

Este fork mantém os créditos dos autores e componentes utilizados no projeto original:

- **Projeto fenshot:** desenvolvido por [Kibitzo](https://kibitzo.com/) / **SORTINO LABS S.R.L.**. Este repositório é um fork independente e não é um produto oficial dos autores originais.
- **Detecção de tabuleiro:** trabalho derivado de [Elucidation/tensorflow_chessbot](https://github.com/Elucidation/tensorflow_chessbot), licenciado sob MIT, conforme os créditos do projeto original.
- **Temas e conjuntos de peças usados no treinamento:** incluem recursos do [Lichess](https://github.com/lichess-org/lila) e outras fontes, sujeitos às respectivas licenças.
- **Tabuleiro/editor do projeto original:** [Lightsquare](https://github.com/kibitzo/lightsquare), conforme a atribuição original.
- **Imagens de peças do projeto original/extensão:** Kibitzo chess pieces, © 2026 Danubian Research AG, CC BY 4.0. Consulte os avisos de licença distribuídos com os arquivos.

### Manutenção do fork WMK

- **Modificações, integração e manutenção:** Walney Moreira Klein.
- **Contato:** walneyk@hotmail.com
- **GitHub:** [WalneyNF](https://github.com/WalneyNF)

Os créditos acima distinguem o trabalho original das modificações realizadas neste fork. Os avisos de copyright e as licenças dos autores e componentes originais devem ser preservados.

## Licença

O código-base do FenShot é distribuído sob a licença **MIT**. Este fork mantém o arquivo [LICENSE](LICENSE) original, incluindo o aviso de copyright de SORTINO LABS S.R.L.

Componentes de terceiros podem possuir licenças próprias. Em especial, caso a versão utilizada inclua Stockfish, observe a licença GPLv3 aplicável aos arquivos do motor. Consulte os arquivos de avisos e as licenças de cada componente antes de redistribuir binários ou versões modificadas.

---

**Idioma:** português brasileiro.
