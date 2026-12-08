# WMK FenShot Studio — plano de produto e arquitetura

> **Screenshot in. Position understood. Analysis ready.**  
> Projeto de evolução do fork `WalneyNF/fenshot`, preservando o reconhecimento original e transformando-o em uma estação de trabalho de análise de posições por imagem.

## 1. Visão do produto

O **WMK FenShot Studio** recebe uma imagem, captura de tela ou diagrama de xadrez, identifica o tabuleiro, reconhece as 64 casas, permite corrigir a posição visualmente, monta o FEN completo e oferece análise local com Stockfish 19 WASM Full.

O produto deve funcionar no navegador, sem enviar imagens ou posições para servidores. Depois que os recursos forem baixados e armazenados pelo navegador, o fluxo principal deverá funcionar offline.

### Princípios

- **Local-first:** reconhecimento, edição, regras e análise executados no dispositivo.
- **Transparência:** confiança por casa, avisos de incerteza e metadados que não podem ser deduzidos da imagem nunca são inventados.
- **Controle do usuário:** toda peça reconhecida pode ser corrigida; FEN pode ser editado/copiar/exportar.
- **Engine opcional:** Stockfish inicia sob demanda, sem bloquear o reconhecimento.
- **Compatibilidade:** manter a aplicação Vite/React e o pacote de reconhecimento existentes.
- **Licenças respeitadas:** separar claramente o código MIT do Stockfish sob GPLv3.

## 2. Fluxo principal

1. Importar imagem por arrastar/soltar, seletor de arquivos ou Ctrl+V.
2. Detectar e recortar o tabuleiro; permitir ajuste manual dos limites se a detecção falhar.
3. Executar o classificador ONNX no navegador.
4. Apresentar a imagem original e a posição reconstruída lado a lado.
5. Exibir confiança global e por casa; destacar casas incertas.
6. Corrigir peças com paleta, mover, remover, girar e inverter o tabuleiro.
7. Definir explicitamente lado a jogar, roques, en passant e contadores.
8. Validar a posição com chess.js e gerar FEN.
9. Analisar com Stockfish 19 WASM Full: avaliação, mate, profundidade, nós, NPS, melhor lance e MultiPV.
10. Copiar FEN, exportar PNG/JSON/PGN de posição e abrir no Lichess.

## 3. Layout da estação

### Cabeçalho
- Marca WMK FenShot Studio.
- Estado do reconhecimento e estado da engine.
- Ações: nova imagem, abrir FEN, configurações e ajuda.

### Área de trabalho
- **Coluna esquerda — Fonte:** imagem original, zoom, ajuste de recorte e histórico de imagens.
- **Centro — Tabuleiro:** tabuleiro reconstruído e editor de peças; coordenadas e orientação.
- **Coluna direita — Dados:** FEN completo, campos de metadados, validação e confiança.
- **Painel inferior — Análise:** avaliação, barra, melhor lance, PVs, profundidade, nós/NPS e controles.

Os painéis devem ser redimensionáveis e recolhíveis. Em telas estreitas, a interface passa para abas sem esconder as ações essenciais.

## 4. Arquitetura proposta

A implementação será incremental, sem reescrever o reconhecedor:

```text
apps/web
  src/
    app/                 # shell, rotas e estado da estação
    recognition/         # integração do recognizer e confiança por casa
    workspace/           # imagem, recorte e layout dos painéis
    board/               # editor e sincronização com FEN
    fen/                 # metadados, validação, importação/exportação
    engine/
      stockfish/         # Worker UCI, protocolo, análise e opções
    analysis/             # avaliação, PV, MultiPV e histórico
    settings/             # preferências locais
packages/fenshot         # classificador e reconhecimento existentes
apps/web/public/engine   # NOTICE e assets locais efetivamente distribuídos
```

### Responsabilidades

- `@scoriiu/fenshot`: detecção, classificação e orientação. Não deve receber responsabilidades de engine.
- `chess.js`: validação de FEN, regras e conversão UCI/SAN.
- `Stockfish.js 19 Full`: análise UCI em Web Worker separado.
- React: estado da sessão e interface.
- IndexedDB: preferências e cache de recursos grandes, quando necessário; não persistir imagens sem ação explícita do usuário.

## 5. Política correta para FEN

Uma imagem estática normalmente permite reconhecer apenas a disposição das peças. Ela **não revela necessariamente**:
- quem deve jogar;
- direitos de roque históricos;
- casa en passant;
- contador de meio-lances;
- número do lance completo.

Portanto, a aplicação deve distinguir:
- **Reconhecido:** disposição das peças e orientação estimada.
- **Inferido:** direitos de roque geometricamente possíveis, sempre marcados como sugestão.
- **Definido pelo usuário:** lado a jogar, roques confirmados, en passant e contadores.

Não apresentar metadados presumidos como se fossem informação reconhecida pela imagem.

## 6. Stockfish 19 WASM Full

A aplicação utiliza `stockfish-19-single.js` e `stockfish-19-single.wasm`, build **Full single-thread** da release v19.0.1 de Stockfish.js. O motor roda em Worker e é compartilhado entre o leitor e o scanner.

### Distribuição e desempenho

A release v19.0.1 de `nmrugg/stockfish.js` publica:
- `stockfish-19-single.js` (loader do Worker);
- `stockfish-19-single.wasm` (aprox. 95 MiB).

O WASM não deve ser adicionado cegamente ao Git como arquivo binário gigante. A implementação deverá:
1. manter os arquivos de engine fora do bundle principal;
2. carregar sob demanda, com progresso e tratamento de falha;
3. verificar tamanho/hash da distribuição antes de ativar a engine;
4. permitir instalação local dos assets para execução offline;
5. oferecer instruções para obter os assets da release oficial e baixá-los para `apps/web/public/engine/`;
6. nunca fazer fallback silencioso para Lite: a interface deve informar qual build está ativa;
7. iniciar com 1 thread na versão single-thread e expor opções suportadas pelo build;
8. interromper a busca ao trocar FEN, fechar o painel ou iniciar outra análise.

A build multithread fica fora do primeiro marco porque exige isolamento de origem (COOP/COEP) e uma estratégia de hospedagem compatível.

### UCI e análise

O serviço deve implementar handshake `uci` / `uciok`, `isready` / `readyok`, `ucinewgame`, `position fen`, `go`, `stop` e `bestmove`. Deve serializar buscas, tratar erros do Worker e evitar callbacks de uma posição antiga contaminarem a análise atual.

Opções planejadas: profundidade, tempo, MultiPV, Threads (limitado ao suportado), Hash (limitado à memória disponível) e ponderação de variantes. Não oferecer opções que a build ativa não suporte.

## 7. Segurança, privacidade e licenças

- Não enviar imagens, FENs ou partidas para telemetria.
- Validar MIME, tamanho e dimensões de arquivos de imagem.
- Revogar Object URLs ao trocar ou fechar a imagem.
- Não executar conteúdo recebido da imagem.
- Exibir aviso de licença GPLv3 e os avisos de copyright do Stockfish.js.
- Manter MIT apenas para os componentes que realmente estejam sob MIT; a engine permanece GPLv3.

## 8. Marcos de desenvolvimento

### M0 — Fundação (este commit)
- Definir escopo, arquitetura, política de FEN, estratégia da engine e critérios de qualidade.

### M1 — Base de engenharia
- Criar serviço UCI independente da tela.
- Implementar carregamento lazy da build Full.
- Criar testes do parser UCI, cancelamento e concorrência.
- Preservar Lite apenas como opção explicitamente identificada durante a migração.

### M2 — Estação de reconhecimento
- Reorganizar o resultado em três áreas: imagem, tabuleiro e dados.
- Exibir confiança por casa e permitir correções rápidas.
- Melhorar metadados do FEN e validação.

### M3 — Análise integrada
- Integrar Stockfish ao resultado do scanner.
- Exibir avaliação, PV, profundidade, nós/NPS e barra de avaliação.
- Atualizar análise automaticamente quando o FEN mudar, com debounce e cancelamento.

### M4 — Persistência e exportação
- Histórico local opcional de sessões.
- Exportação/importação JSON, FEN e PNG.
- Cache local da engine para uso offline.

### M5 — Qualidade e distribuição
- Testes unitários, fixtures reais e smoke tests no navegador.
- Verificação de build, acessibilidade, responsividade e offline.
- Manual em português e documentação de instalação no Windows.

## 9. Critérios de aceite

- O scanner continua reconhecendo os fixtures atuais sem regressões.
- A posição pode ser corrigida sem editar FEN manualmente.
- A aplicação nunca afirma que reconheceu metadados invisíveis na imagem.
- O FEN copiado é validado e corresponde ao tabuleiro exibido.
- A análise roda fora da thread principal.
- Trocar a posição interrompe a busca anterior.
- Falha ou ausência da engine não impede reconhecer, editar e copiar FEN.
- O usuário consegue identificar se está usando Stockfish Full ou outra build.
- O modo offline funciona depois da instalação/cache dos recursos necessários.

## 10. Referências técnicas

- Projeto base: https://github.com/WalneyNF/fenshot
- Stockfish.js: https://github.com/nmrugg/stockfish.js
- Release Stockfish.js 19: https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.1
- Stockfish oficial: https://github.com/official-stockfish/Stockfish
- chess.js: https://github.com/WalneyNF/chess.js

---

**Direção do produto:** não é apenas um conversor de screenshot para FEN. É uma bancada local de captura, correção, validação e análise de posições de xadrez.
