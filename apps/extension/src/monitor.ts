import { createRecognizer, resolveOrientation } from "@scoriiu/fenshot";
import { Chess, type Square } from "chess.js";
import modelUrl from "../../../packages/fenshot/model/chess-tiles-v2.onnx?url";
import ortMjsUrl from "./ort/ort-wasm-simd-threaded.mjs?url";
import ortWasmUrl from "./ort/ort-wasm-simd-threaded.wasm?url";

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const startButton = byId<HTMLButtonElement>("start");
const stopButton = byId<HTMLButtonElement>("stop");
const captureNowButton = byId<HTMLButtonElement>("capture-now");
const hintButton = byId<HTMLButtonElement>("hint-now");
const hintAnnotation = byId<HTMLParagraphElement>("hint-annotation");
const layerBestButton = byId<HTMLButtonElement>("layer-best");
const layerAlternativesButton = byId<HTMLButtonElement>("layer-alternatives");
const layerReplyButton = byId<HTMLButtonElement>("layer-reply");
const analyzeButton = byId<HTMLButtonElement>("analyze");
const openStudyButton = byId<HTMLButtonElement>("open-study");
const intervalSelect = byId<HTMLSelectElement>("interval");
const statusText = byId<HTMLSpanElement>("status");
const countText = byId<HTMLSpanElement>("count");
const lamp = byId<HTMLSpanElement>("lamp");
const preview = byId<HTMLImageElement>("preview");
const captureTime = byId<HTMLParagraphElement>("capture-time");
const analysisStatus = byId<HTMLParagraphElement>("analysis-status");
const positionOutput = byId<HTMLPreElement>("position");
const liveBoard = byId<HTMLDivElement>("live-board");
const lastMoveOutput = byId<HTMLElement>("last-move");
const turnNameOutput = byId<HTMLElement>("turn-name");
const turnIndicator = byId<HTMLElement>("turn-indicator");

let timer: number | undefined;
let captureBusy = false;
let latestScreenBlob: Blob | null = null;
let latestUrl: string | null = null;
let captureCount = 0;
let lastPlacement = "";
let previousPlacement = "";
let recognizer: ReturnType<typeof createRecognizer> | null = null;
let engineWorker: Worker | null = null;
let engineReady = false;
let hintSearching = false;
let detectedTurn: "w" | "b" | null = null;
let currentDetectedMove: DetectedMove | null = null;
let hintMove: { from: number; to: number } | null = null;
let hintFen = "";
let enginePvs = new Map<number, { pv: string[]; score: string }>();
let analysisArrows: { best: { from: number; to: number } | null; alternatives: { from: number; to: number }[]; reply: { from: number; to: number } | null } = { best: null, alternatives: [], reply: null };
let showBestLayer = true;
let showAlternativeLayer = false;
let showReplyLayer = false;

type DetectedMove = { text: string; nextTurn: string; from: number; to: number };

function sendHintCommand(command: string) {
  engineWorker?.postMessage(command);
}

function parseEngineInfo(line: string) {
  if (!line.startsWith("info ") || !line.includes(" pv ")) return;
  const multipv = Number(line.match(/\bmultipv (\d+)/)?.[1] ?? 1);
  const pv = (line.split(" pv ")[1] ?? "").trim().split(/\s+/).filter(token => /^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(token));
  if (pv.length) enginePvs.set(multipv, { pv, score: line.match(/\bscore (?:cp|mate) (-?\d+)/)?.[1] ?? "" });
}

function uciArrow(uci: string | undefined): { from: number; to: number } | null {
  if (!uci || !/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(uci)) return null;
  const index = (square: string) => (8 - Number(square[1])) * 8 + square.charCodeAt(0) - 97;
  return { from: index(uci.slice(0, 2)), to: index(uci.slice(2, 4)) };
}

function refreshLayerButtons() {
  for (const [button, active] of [[layerBestButton, showBestLayer], [layerAlternativesButton, showAlternativeLayer], [layerReplyButton, showReplyLayer]] as const) {
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  }
}

function renderAnalysisLayers() {
  renderLiveBoard(lastPlacement, currentDetectedMove,
    showBestLayer ? analysisArrows.best : null,
    showAlternativeLayer ? analysisArrows.alternatives : [],
    showReplyLayer ? analysisArrows.reply : null);
}

function runHintSearch() {
  if (!detectedTurn || !lastPlacement) {
    hintAnnotation.textContent = "Não há turno confirmado. Faça outra captura após um lance para identificar quem joga.";
    hintSearching = false;
    hintButton.disabled = true;
    return;
  }
  hintFen = lastPlacement + " " + detectedTurn + " - - 0 1";
  hintMove = null;
  enginePvs.clear();
  analysisArrows = { best: null, alternatives: [], reply: null };
  renderLiveBoard(lastPlacement, currentDetectedMove, null);
  hintAnnotation.textContent = "Stockfish 19 analisando a posição...";
  sendHintCommand("ucinewgame");
  sendHintCommand("position fen " + hintFen);
  sendHintCommand("go depth 12");
}

function ensureHintEngine() {
  if (engineWorker) return;
  engineWorker = new Worker(chrome.runtime.getURL("engine/stockfish-19-single.js"));
  engineWorker.onmessage = (event: MessageEvent) => {
    const line = String(event.data ?? "");
    if (line === "uciok") {
      sendHintCommand("setoption name Hash value 32");
      sendHintCommand("setoption name MultiPV value 3");
      sendHintCommand("isready");
      return;
    }
    if (line === "readyok") {
      engineReady = true;
      if (hintSearching) runHintSearch();
      return;
    }
    if (line.startsWith("info ")) {
      parseEngineInfo(line);
      return;
    }
    if (line.startsWith("bestmove ")) {
      const uci = line.trim().split(/\s+/)[1];
      hintSearching = false;
      hintButton.disabled = !detectedTurn || !lastPlacement;
      if (!uci || uci === "(none)" || uci === "0000") {
        hintAnnotation.textContent = "Stockfish não encontrou um lance legal nesta posição. Confira as peças e o turno reconhecidos.";
        return;
      }
      const from = uci.slice(0, 2) as Square;
      const to = uci.slice(2, 4) as Square;
      const currentFen = lastPlacement + " " + detectedTurn + " - - 0 1";
      if (currentFen !== hintFen) {
        hintAnnotation.textContent = "A posição mudou durante a análise. Capture novamente e peça outra dica.";
        return;
      }
      try {
        const game = new Chess(hintFen);
        const move = uci.length > 4
          ? game.move({ from, to, promotion: uci[4] as "q" | "r" | "b" | "n" })
          : game.move({ from, to });
        const fromIndex = (8 - Number(from[1])) * 8 + from.charCodeAt(0) - 97;
        const toIndex = (8 - Number(to[1])) * 8 + to.charCodeAt(0) - 97;
        hintMove = { from: fromIndex, to: toIndex };
        const pv1 = enginePvs.get(1)?.pv ?? [];
        const pv2 = enginePvs.get(2)?.pv ?? [];
        const pv3 = enginePvs.get(3)?.pv ?? [];
        analysisArrows = {
          best: hintMove,
          alternatives: [uciArrow(pv2[0]), uciArrow(pv3[0])].filter((arrow): arrow is { from: number; to: number } => arrow !== null),
          reply: uciArrow(pv1[1])
        };
        renderAnalysisLayers();
        const alternativesText = [pv2[0], pv3[0]].filter((candidate): candidate is string => Boolean(candidate)).map(candidate => {
          try {
            const altGame = new Chess(hintFen);
            return altGame.move({ from: candidate.slice(0, 2) as Square, to: candidate.slice(2, 4) as Square, promotion: candidate[4] as "q" | "r" | "b" | "n" | undefined }).san;
          } catch { return candidate.slice(0, 4); }
        });
        hintAnnotation.textContent = "Stockfish: " + move.san + (alternativesText.length ? " · Alternativas: " + alternativesText.join(", ") : "") + ". Laranja = resposta prevista do adversário na principal variante; não significa necessariamente ameaça forçada. FEN parcial: roque/en passant não inferidos.";
      } catch {
        hintAnnotation.textContent = "O lance sugerido não pôde ser convertido para notação. Confira a leitura do tabuleiro.";
      }
      return;
    }
  };
  engineWorker.postMessage("uci");
}

function requestHint() {
  if (hintSearching) {
    sendHintCommand("stop");
    hintSearching = false;
    hintButton.disabled = !detectedTurn || !lastPlacement;
    hintAnnotation.textContent = "Consulta interrompida.";
    return;
  }
  if (!detectedTurn || !lastPlacement) {
    hintAnnotation.textContent = "Turno não confirmado. Capture mais uma posição depois que alguém jogar.";
    return;
  }
  hintSearching = true;
  hintButton.disabled = true;
  ensureHintEngine();
  if (engineReady) runHintSearch();
}

function getRecognizer() {
  if (!recognizer) {
    recognizer = createRecognizer({ modelUrl, wasmPaths: { mjs: ortMjsUrl, wasm: ortWasmUrl } });
    recognizer.warmUp();
  }
  return recognizer;
}

function setRunning(running: boolean, message: string) {
  statusText.textContent = message;
  lamp.classList.toggle("on", running);
  startButton.disabled = running;
  stopButton.disabled = !running;
  intervalSelect.disabled = running;
}

function expandPlacement(placement: string): string[] {
  const rows = placement.split("/");
  if (rows.length !== 8) throw new Error("A posição reconhecida não contém oito fileiras.");
  return rows.flatMap(row => {
    const squares: string[] = [];
    for (const char of row) {
      if (/^[1-8]$/.test(char)) squares.push(...Array(Number(char)).fill(""));
      else squares.push(char);
    }
    if (squares.length !== 8) throw new Error("Fileira inválida no reconhecimento.");
    return squares;
  });
}

function squareName(index: number): string {
  return "abcdefgh"[index % 8] + String(8 - Math.floor(index / 8));
}

function confidenceAtBoardIndex(confidences: number[], boardIndex: number, orientation: "white" | "black"): number {
  const rank = Math.floor(boardIndex / 8);
  const file = boardIndex % 8;
  const sourceIndex = orientation === "black"
    ? rank * 8 + (7 - file)
    : (7 - rank) * 8 + file;
  return confidences[sourceIndex] ?? 0;
}

function uncertainBoardSquares(confidences: number[], orientation: "white" | "black"): number[] {
  return confidences.reduce<number[]>((indexes, confidence, sourceIndex) => {
    if (confidence < 0.7) {
      const sourceRank = Math.floor(sourceIndex / 8);
      const file = sourceIndex % 8;
      indexes.push(orientation === "black"
        ? sourceRank * 8 + (7 - file)
        : (7 - sourceRank) * 8 + file);
    }
    return indexes;
  }, []);
}

function detectLastMove(previous: string, current: string): DetectedMove | null {
  if (!previous) return null;
  const before = expandPlacement(previous);
  const after = expandPlacement(current);
  const changed = before.map((piece, index) => piece !== after[index] ? index : -1).filter(index => index >= 0);
  if (changed.length === 2) {
    const from = changed.find(index => before[index] && !after[index]);
    const to = changed.find(index => after[index] && index !== from);
    if (from !== undefined && to !== undefined) {
      const movingPiece = before[from];
      return {
        text: squareName(from) + " → " + squareName(to) + (before[to] ? " (captura)" : ""),
        nextTurn: movingPiece === movingPiece.toUpperCase() ? "Pretas" : "Brancas",
        from,
        to
      };
    }
  }
  if (changed.length === 4) {
    const kingFrom = changed.find(index => before[index] === "K" || before[index] === "k");
    const kingTo = changed.find(index => after[index] === "K" || after[index] === "k");
    if (kingFrom !== undefined && kingTo !== undefined) {
      const white = before[kingFrom] === "K";
      return {
        text: white ? "Roque das brancas" : "Roque das pretas",
        nextTurn: white ? "Pretas" : "Brancas",
        from: kingFrom,
        to: kingTo
      };
    }
  }
  return null;
}

function addMoveOverlay(from: number, to: number) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "move-overlay");
  svg.setAttribute("viewBox", "0 0 8 8");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-label", "Último movimento destacado em rosa com seta");
  const defs = document.createElementNS(ns, "defs");
  const marker = document.createElementNS(ns, "marker");
  marker.setAttribute("id", "move-arrow-head");
  marker.setAttribute("markerWidth", "0.8");
  marker.setAttribute("markerHeight", "0.8");
  marker.setAttribute("refX", "0.55");
  marker.setAttribute("refY", "0.3");
  marker.setAttribute("orient", "auto");
  marker.setAttribute("markerUnits", "userSpaceOnUse");
  const head = document.createElementNS(ns, "path");
  head.setAttribute("d", "M0,0 L0.6,0.3 L0,0.6 Z");
  head.setAttribute("fill", "#ff36a6");
  marker.append(head);
  defs.append(marker);
  svg.append(defs);

  for (const square of [from, to]) {
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", String(square % 8));
    rect.setAttribute("y", String(Math.floor(square / 8)));
    rect.setAttribute("width", "1");
    rect.setAttribute("height", "1");
    rect.setAttribute("fill", "#ff36a6");
    rect.setAttribute("fill-opacity", "0.16");
    rect.setAttribute("stroke", "#ff36a6");
    rect.setAttribute("stroke-opacity", "0.72");
    rect.setAttribute("stroke-width", "0.045");
    svg.append(rect);
  }

  const line = document.createElementNS(ns, "line");
  line.setAttribute("x1", String((from % 8) + 0.5));
  line.setAttribute("y1", String(Math.floor(from / 8) + 0.5));
  line.setAttribute("x2", String((to % 8) + 0.5));
  line.setAttribute("y2", String(Math.floor(to / 8) + 0.5));
  line.setAttribute("stroke", "#ff36a6");
  line.setAttribute("stroke-opacity", "0.76");
  line.setAttribute("stroke-width", "0.095");
  line.setAttribute("stroke-linecap", "round");
  line.setAttribute("marker-end", "url(#move-arrow-head)");
  svg.append(line);
  liveBoard.append(svg);
}

function renderLiveBoard(placement: string, move: DetectedMove | null = null, hint: { from: number; to: number } | null = null, alternatives: { from: number; to: number }[] = [], reply: { from: number; to: number } | null = null, uncertainSquares: number[] = []) {
  const squares = expandPlacement(placement);
  const uncertain = new Set(uncertainSquares);
  liveBoard.replaceChildren();
  squares.forEach((piece, index) => {
    const cell = document.createElement("div");
    cell.className = "live-square " + (((Math.floor(index / 8) + index % 8) % 2) ? "dark" : "light");
    if (piece) {
      const image = document.createElement("img");
      const color = piece === piece.toUpperCase() ? "w" : "b";
      image.src = chrome.runtime.getURL("pieces/Merida/" + color + piece.toLowerCase() + ".svg");
      image.alt = piece;
      image.draggable = false;
      if (uncertain.has(index)) image.style.opacity = "0.48";
      cell.append(image);
    }
    if (uncertain.has(index)) {
      cell.classList.add("uncertain-square");
      cell.title = "Peça indicada pelo modelo, mas com baixa confiança";
      const marker = document.createElement("span");
      marker.className = "uncertain-piece";
      marker.textContent = "?";
      cell.append(marker);
    }
    liveBoard.append(cell);
  });
  if (move) addMoveOverlay(move.from, move.to);
  if (hint) addArrowOverlay(hint.from, hint.to, "#20d889", "best", 0.15);
  alternatives.forEach((arrow, index) => addArrowOverlay(arrow.from, arrow.to, index === 0 ? "#38a8ff" : "#8b7cff", "alternative-" + index, 0.11));
  if (reply) addArrowOverlay(reply.from, reply.to, "#ff9b42", "reply", 0.13);
}

function addArrowOverlay(from: number, to: number, color: string, key: string, opacity: number) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "move-overlay hint-overlay");
  svg.setAttribute("viewBox", "0 0 8 8");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-label", "Sugestão do Stockfish em verde");
  const defs = document.createElementNS(ns, "defs");
  const marker = document.createElementNS(ns, "marker");
  marker.setAttribute("id", "hint-arrow-head-" + key);
  marker.setAttribute("markerWidth", "0.8"); marker.setAttribute("markerHeight", "0.8");
  marker.setAttribute("refX", "0.55"); marker.setAttribute("refY", "0.3");
  marker.setAttribute("orient", "auto"); marker.setAttribute("markerUnits", "userSpaceOnUse");
  const head = document.createElementNS(ns, "path");
  head.setAttribute("d", "M0,0 L0.6,0.3 L0,0.6 Z"); head.setAttribute("fill", color);
  marker.append(head); defs.append(marker); svg.append(defs);
  for (const square of [from, to]) {
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", String(square % 8)); rect.setAttribute("y", String(Math.floor(square / 8)));
    rect.setAttribute("width", "1"); rect.setAttribute("height", "1");
    rect.setAttribute("fill", color); rect.setAttribute("fill-opacity", String(opacity));
    rect.setAttribute("stroke", color); rect.setAttribute("stroke-opacity", "0.68"); rect.setAttribute("stroke-width", "0.045");
    svg.append(rect);
  }
  const line = document.createElementNS(ns, "line");
  line.setAttribute("x1", String((from % 8) + 0.5)); line.setAttribute("y1", String(Math.floor(from / 8) + 0.5));
  line.setAttribute("x2", String((to % 8) + 0.5)); line.setAttribute("y2", String(Math.floor(to / 8) + 0.5));
  line.setAttribute("stroke", color); line.setAttribute("stroke-opacity", "0.76"); line.setAttribute("stroke-width", "0.095");
  line.setAttribute("stroke-linecap", "round"); line.setAttribute("marker-end", "url(#hint-arrow-head-" + key + ")");
  svg.append(line); liveBoard.append(svg);
}

async function cropToBoard(sourceBlob: Blob, crop: { left: number; top: number; right: number; bottom: number }): Promise<Blob> {
  const bitmap = await createImageBitmap(sourceBlob);
  try {
    const x = Math.max(0, Math.floor(crop.left * bitmap.width));
    const y = Math.max(0, Math.floor(crop.top * bitmap.height));
    const right = Math.min(bitmap.width, Math.ceil(crop.right * bitmap.width));
    const bottom = Math.min(bitmap.height, Math.ceil(crop.bottom * bitmap.height));
    if (right <= x || bottom <= y) throw new Error("O recorte detectado ficou fora da imagem.");
    const canvas = document.createElement("canvas");
    canvas.width = right - x;
    canvas.height = bottom - y;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível criar o recorte do tabuleiro.");
    context.drawImage(bitmap, x, y, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Falha ao gerar imagem recortada.")), "image/jpeg", 0.92)
    );
  } finally { bitmap.close(); }
}

async function showBoardPreview(blob: Blob, message: string) {
  if (latestUrl) URL.revokeObjectURL(latestUrl);
  latestUrl = URL.createObjectURL(blob);
  preview.src = latestUrl;
  captureTime.textContent = "Recorte da região detectada · " + new Date().toLocaleTimeString();
  analysisStatus.textContent = message;
}

async function recognizeLatest() {
  if (!latestScreenBlob) {
    analysisStatus.textContent = "Clique em Capturar agora para obter a imagem da partida.";
    return;
  }
  analysisStatus.textContent = "Localizando o tabuleiro e reconhecendo as peças...";
  try {
    const result = await getRecognizer().recognize(latestScreenBlob);
    if (!result) {
      analysisStatus.textContent = "Não encontrei um tabuleiro nesta captura. Tente novamente com o tabuleiro totalmente visível.";
      return;
    }
    if (!result.frame?.width || !result.frame?.height) throw new Error("O reconhecedor não informou as dimensões da imagem.");
    const { x0, y0, x1, y1 } = result.corners;
    const padX = (x1 - x0) * 0.012;
    const padY = (y1 - y0) * 0.012;
    const crop = {
      left: Math.max(0, (x0 - padX) / result.frame.width),
      top: Math.max(0, (y0 - padY) / result.frame.height),
      right: Math.min(1, (x1 + padX) / result.frame.width),
      bottom: Math.min(1, (y1 + padY) / result.frame.height),
    };
    const boardImage = await cropToBoard(latestScreenBlob, crop);
    await showBoardPreview(boardImage, "Tabuleiro localizado. Conferindo a leitura das peças...");
    if (!result.plausible) {
      analysisStatus.textContent = "A região foi localizada, mas a leitura não contém os dois reis. Mantive o último tabuleiro válido; confira o recorte abaixo.";
      return;
    }
    // Exibe a leitura provisória para o usuário nunca ficar sem tabuleiro,
    // mas não a usa para inferir lances, turno, FEN ou dicas enquanto houver
    // baixa confiança. A próxima leitura confiável substitui esta prévia.
    if (!result.reliable) {
      // A confiança baixa bloqueia FEN/Stockfish, mas não deve bloquear a
      // comparação visual entre duas capturas consecutivas. Só aceitamos o
      // destaque quando origem e destino têm confiança individual >= 70%.
      const orientedPreview = resolveOrientation(result.placement);
      const previewPlacement = orientedPreview.placement;
      const previewMove = detectLastMove(previousPlacement, previewPlacement);
      const moveIsConfident = previewMove !== null &&
        confidenceAtBoardIndex(result.confidences, previewMove.from, orientedPreview.orientation) >= 0.7 &&
        confidenceAtBoardIndex(result.confidences, previewMove.to, orientedPreview.orientation) >= 0.7;
      const positionChanged = previousPlacement !== previewPlacement;
      const uncertainSquares = uncertainBoardSquares(result.confidences, orientedPreview.orientation);

      if (moveIsConfident && previewMove) {
        currentDetectedMove = previewMove;
        detectedTurn = previewMove.nextTurn === "Brancas" ? "w" : "b";
        lastMoveOutput.textContent = previewMove.text;
        turnNameOutput.textContent = previewMove.nextTurn;
        hintAnnotation.textContent = "Último lance detectado por comparação: " + previewMove.text + ". A leitura ainda tem casas incertas; dica e análise continuam bloqueadas.";
      } else if (!previousPlacement) {
        currentDetectedMove = null;
        detectedTurn = null;
        lastMoveOutput.textContent = "Primeira posição capturada";
        turnNameOutput.textContent = "Indefinido";
      } else if (positionChanged) {
        currentDetectedMove = null;
        detectedTurn = null;
        lastMoveOutput.textContent = "Lance não confirmado";
        turnNameOutput.textContent = "Indefinido";
        hintAnnotation.textContent = "A posição mudou, mas não consegui confirmar um único lance com confiança nas casas de origem e destino.";
      }

      // O tabuleiro provisório é atualizado para que o usuário veja as peças,
      // com marcação nas casas de baixa confiança. Não altera lastPlacement.
      renderLiveBoard(previewPlacement, currentDetectedMove, null, [], null, uncertainSquares);
      previousPlacement = previewPlacement;
      turnIndicator.textContent = "Leitura não confiável";
      hintButton.disabled = true;
      openStudyButton.disabled = true;
      analysisStatus.textContent =
        "Posição provisória comparada · confiança mínima " + (result.minConfidence * 100).toFixed(1) +
        "% · média " + (result.meanConfidence * 100).toFixed(1) +
        "%. Lance destacado somente quando origem e destino superam 70%; Stockfish bloqueado até leitura confiável.";
      return;
    }
    const oriented = resolveOrientation(result.placement);
    const currentPlacement = oriented.placement;
    const move = detectLastMove(previousPlacement, currentPlacement);
    const positionChanged = previousPlacement !== currentPlacement;
    if (positionChanged) {
      hintMove = null;
      analysisArrows = { best: null, alternatives: [], reply: null };
      if (hintSearching) { sendHintCommand("stop"); hintSearching = false; }
      hintAnnotation.textContent = "Posição atualizada. Clique em Dica para consultar o Stockfish.";
    }
    if (move) currentDetectedMove = move;
    else if (positionChanged) currentDetectedMove = null;
    if (move) {
      detectedTurn = move.nextTurn === "Brancas" ? "w" : "b";
      lastMoveOutput.textContent = move.text;
      turnNameOutput.textContent = move.nextTurn;
      turnIndicator.textContent = "Vez das " + move.nextTurn.toLowerCase();
    } else if (!previousPlacement) {
      detectedTurn = null;
      lastMoveOutput.textContent = "Primeira posição capturada";
      turnNameOutput.textContent = "Indefinido";
      turnIndicator.textContent = "Turno: aguardando lance";
    } else if (positionChanged) {
      detectedTurn = null;
      lastMoveOutput.textContent = "Lance não identificado";
      turnNameOutput.textContent = "Indefinido";
      turnIndicator.textContent = "Turno: não confirmado";
      hintAnnotation.textContent = "A posição foi atualizada, mas não foi possível isolar um único lance entre as capturas. Capture novamente logo após cada jogada para confirmar o turno.";
    }
    previousPlacement = currentPlacement;
    lastPlacement = currentPlacement;
    hintButton.disabled = !detectedTurn || !lastPlacement || hintSearching;
    renderLiveBoard(currentPlacement, currentDetectedMove, hintMove);
    positionOutput.textContent =
      "FEN (peças): " + lastPlacement + "\n" +
      "Confiança mínima: " + (result.minConfidence * 100).toFixed(1) + "%\n" +
      "Confiança média: " + (result.meanConfidence * 100).toFixed(1) + "%";
    positionOutput.hidden = true;
    await chrome.storage.local.set({ wmkStudyPlacement: lastPlacement });
    openStudyButton.disabled = false;
    analysisStatus.textContent = result.reliable
      ? "Tabuleiro atualizado com peças Merida. Último lance destacado em rosa."
      : "Tabuleiro atualizado com peças Merida, mas há casas com baixa confiança. Confira a leitura antes de confiar no lance/turno.";
  } catch (error) {
    analysisStatus.textContent = "Falha no reconhecimento: " + (error instanceof Error ? error.message : String(error));
  }
}

async function captureOnce(manual = false) {
  if (captureBusy) {
    if (manual) analysisStatus.textContent = "Já existe uma captura em andamento. Aguarde alguns instantes.";
    return;
  }
  captureBusy = true;
  captureNowButton.disabled = true;
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (typeof tab?.windowId !== "number") throw new Error("Não encontrei a janela ativa do navegador.");
    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "jpeg", quality: 90 });
    const response = await fetch(dataUrl);
    latestScreenBlob = await response.blob();
    captureCount += 1;
    countText.textContent = captureCount + (captureCount === 1 ? " captura" : " capturas");
    await recognizeLatest();
    if (manual) statusText.textContent = "Captura manual concluída.";
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    statusText.textContent = "Falha na captura: " + message;
    analysisStatus.textContent = "Não consegui capturar a aba ativa. " + message;
  } finally {
    captureBusy = false;
    captureNowButton.disabled = false;
  }
}

function startCapture() {
  if (timer !== undefined) return;
  const interval = Math.max(1000, Number(intervalSelect.value));
  setRunning(true, "Monitor automático ativo · " + (interval / 1000).toLocaleString("pt-BR") + " s");
  void captureOnce();
  timer = window.setInterval(() => void captureOnce(), interval);
}

function stopCapture() {
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
  setRunning(false, "Monitor automático pausado");
}

captureNowButton.addEventListener("click", () => void captureOnce(true));
hintButton.addEventListener("click", requestHint);
layerBestButton.addEventListener("click", () => { showBestLayer = !showBestLayer; refreshLayerButtons(); if (analysisArrows.best) renderAnalysisLayers(); });
layerAlternativesButton.addEventListener("click", () => { showAlternativeLayer = !showAlternativeLayer; refreshLayerButtons(); if (analysisArrows.best) renderAnalysisLayers(); });
layerReplyButton.addEventListener("click", () => { showReplyLayer = !showReplyLayer; refreshLayerButtons(); if (analysisArrows.best) renderAnalysisLayers(); });
refreshLayerButtons();
startButton.addEventListener("click", startCapture);
stopButton.addEventListener("click", stopCapture);
analyzeButton.addEventListener("click", () => void recognizeLatest());
openStudyButton.addEventListener("click", async () => {
  await chrome.tabs.create({ url: chrome.runtime.getURL("study.html"), active: true });
});

stopCapture();
getRecognizer();

window.addEventListener("beforeunload", () => {
  stopCapture();
  if (latestUrl) URL.revokeObjectURL(latestUrl);
});
