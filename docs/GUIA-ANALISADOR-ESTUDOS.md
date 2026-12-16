# Guia do analisador de partidas e estudos — WMK FenShot Studio

O WMK FenShot Studio combina reconhecimento visual de tabuleiros, construção de posição FEN e análise local com Stockfish 19. A proposta é transformar uma partida que está acontecendo no navegador em uma oportunidade de estudo: reconhecer a posição, sugerir planos, comparar a escolha do jogador com a engine e explicar ideias do xadrez.

## O que o analisador faz hoje

1. **Captura do tabuleiro:** captura a aba visível e procura a região do tabuleiro.
2. **Reconhecimento das peças:** classifica as 64 casas com o modelo ONNX local e monta a disposição FEN.
3. **Orientação:** ajusta a leitura conforme o lado do tabuleiro que está embaixo.
4. **Acompanhamento de lances:** compara capturas consecutivas para tentar identificar origem, destino e o lado que deve jogar em seguida.
5. **Último lance:** destaca o movimento detectado em rosa, com casas e seta.
6. **Dica Stockfish:** consulta o Stockfish 19 local, sem enviar a posição para um serviço externo.
7. **Variantes:** solicita MultiPV 3 para obter a melhor linha e alternativas.
8. **Camadas visuais:** verde para o melhor lance, azul/violeta para alternativas e laranja para a resposta prevista do adversário. As marcações são translúcidas e podem ser ligadas ou desligadas.
9. **Estudo da posição:** a sugestão é exibida sem executar o lance no tabuleiro do site. O jogador continua no controle da partida.

## Legenda das cores

| Cor | Significado |
|---|---|
| Rosa | Último lance reconhecido na partida |
| Verde | Primeiro lance da melhor variante do Stockfish |
| Azul | Primeiro lance da segunda variante |
| Violeta | Primeiro lance da terceira variante |
| Laranja | Resposta do adversário prevista na principal variante |

A seta laranja mostra o segundo lance da principal variante (a resposta calculada pelo motor). Ela é uma previsão condicionada à linha escolhida, não uma lista completa de ameaças nem uma prova de que aquela resposta é forçada.

## FEN: o que ela representa

FEN descreve uma posição em seis campos:

1. disposição das peças;
2. lado a jogar (w para brancas, b para pretas);
3. direitos de roque;
4. casa de en passant;
5. contador de meio-lances;
6. número do lance completo.

O reconhecimento de uma imagem consegue estimar principalmente a disposição das peças. O turno pode ser inferido comparando duas posições sucessivas, mas essa inferência depende de capturas corretas e de não haver lances perdidos entre elas. Direitos de roque, en passant e contadores não são dedutíveis com segurança de uma imagem isolada.

**Importante: uma FEN não garante, por si só, que a análise esteja correta.** Se uma peça for reconhecida na casa errada, se o turno estiver incorreto ou se os metadados da FEN estiverem incompletos, a engine analisará fielmente uma posição diferente da posição real. Confira o tabuleiro e o turno antes de confiar na recomendação. Em especial, roque e en passant podem alterar a legalidade dos lances.

## Como estudar uma jogada

1. Capture a posição e confira se todas as peças estão nas casas corretas.
2. Confirme de quem é a vez. Se o turno ainda não estiver confirmado, faça outra captura depois do próximo lance.
3. Clique em **Dica** e observe o lance verde.
4. Ative uma camada por vez para comparar alternativas e resposta prevista.
5. Antes de mover, pergunte: o que meu lance ameaça? O que o adversário pode responder? Minha peça ficará atacada ou desprotegida?
6. Quando o jogador fizer outro lance, capture novamente e compare a escolha real com a sugestão anterior.
7. Não classifique automaticamente todo lance diferente como erro. Uma alternativa pode ser igualmente boa ou até melhor; é preciso analisar a posição resultante e a avaliação.

## Limitações conhecidas

- A leitura visual pode falhar por baixa resolução, animações, peças sobrepostas, temas incomuns, coordenadas ou efeitos gráficos.
- Se mais de um lance ocorrer entre duas capturas, a comparação simples pode não identificar o último movimento corretamente.
- A inferência de turno não é infalível; deve ser conferida.
- A FEN parcial atualmente construída pelo monitor não recupera automaticamente todos os direitos de roque, en passant e contadores.
- O Stockfish calcula a melhor jogada para a posição e os parâmetros recebidos; ele não sabe se a imagem foi reconhecida corretamente.
- MultiPV apresenta linhas candidatas do motor, não necessariamente três planos estratégicos independentes.
- Uma resposta prevista na variante principal não equivale a uma detecção completa de ameaças táticas.

## Caminho de evolução: ensinar xadrez, não apenas mostrar a engine

As próximas etapas propostas para o projeto são:

### 1. Comparador de jogadas
Guardar a posição antes do lance, a recomendação, a jogada realizada e a posição depois dela. Reanalisar ambas com profundidade controlada e estimar a perda em centipawns, levando em conta o ponto de vista do jogador. A classificação (boa, imprecisão, erro ou grave) deverá usar limites configuráveis e ser apresentada como estimativa, não como verdade absoluta.

### 2. Detector de temas táticos
Explicar, quando aplicável, xeque, mate em um/dois, peça pendurada, peça atacada e insuficientemente defendida, ataque duplo, garfo, cravada, espeto, raio-X, descoberto, desvio e atração. Cada alerta deve apontar as casas envolvidas e explicar a sequência legal que justifica o aviso.

### 3. Professor de aberturas
Reconhecer a sequência inicial de lances, identificar a abertura ou defesa quando possível e mostrar princípios: controle do centro, desenvolvimento, segurança do rei, tempo e erros típicos. Incluir linhas curtas e posições de referência, sem exigir que o iniciante memorize códigos ECO.

### 4. Treinador de mates rápidos
Criar lições interativas sobre padrões como Mate do Pastor, mate da escadinha, mate de corredor e mates básicos. Explicar a ameaça, as casas vulneráveis e como defender; não ensinar apenas uma sequência para decorar.

### 5. Caderno de estudos
Adicionar um bloco de notas associado à partida e ao lance: anotações livres, comentários por posição, perguntas para revisar e marcações como “não entendi”, “rever” e “ideia importante”. Permitir salvar/exportar junto com PGN e FEN, preservando o estudo localmente.

### 6. Trilhas para iniciantes
Organizar o aprendizado em módulos progressivos: regras e notação, valor e segurança das peças, mates básicos, princípios de abertura, tática, planos de meio-jogo e finais. Cada explicação deve incluir exemplo no tabuleiro, pergunta curta e exercício.

## Princípio do projeto

A engine é uma ferramenta de cálculo, não substitui a compreensão humana. O objetivo do WMK FenShot Studio é conectar a posição real, a análise verificável e uma explicação didática. Quando houver incerteza no reconhecimento ou na FEN, a interface deve avisar em vez de apresentar uma sugestão como certeza.
