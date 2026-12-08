import { useEffect, useState } from "react";
import { Chess } from "chess.js";
import { scoreText, watch, type Thought } from "./read/engine";

function sanLine(fen: string, moves: string[]): string {
  try {
    const chess = new Chess(fen);
    const san: string[] = [];
    for (const uci of moves) {
      const from = uci.slice(0, 2), to = uci.slice(2, 4), promotion = uci[4] as "q" | "r" | "b" | "n" | undefined;
      const move = chess.move({ from, to, ...(promotion ? { promotion } : {}) });
      if (!move) break;
      san.push(move.san);
    }
    return san.join(" ") || "Aguardando lances...";
  } catch { return moves.join(" "); }
}

export function EngineAnalysis({ fen, disabled }: { fen: string; disabled: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const [thought, setThought] = useState<Thought | null>(null);
  useEffect(() => {
    setThought(null);
    if (!enabled || disabled) return;
    let alive = true;
    const stop = watch(fen, (next) => { if (alive) setThought(next); });
    return () => { alive = false; stop(); };
  }, [fen, enabled, disabled]);
  return (
    <section className="wmk-engine" aria-label="Análise Stockfish">
      <div className="wmk-engine-head">
        <div><strong>WMK Engine Analysis</strong><small>Stockfish 19 · WASM Full · execução local no navegador</small></div>
        <button type="button" className="btn btn-primary" disabled={disabled} onClick={() => setEnabled((v) => !v)}>{enabled ? "Parar análise" : "Analisar posição"}</button>
      </div>
      {disabled ? <p className="wmk-engine-note">Corrija a posição antes de analisar: o FEN atual não é válido.</p> :
        enabled ? thought ? (
          <div className="wmk-engine-result">
            <div className="wmk-engine-score"><span>{scoreText(thought)}</span><small>avaliação · profundidade {thought.depth}</small></div>
            <div className="wmk-engine-pv"><small>VARIANTE PRINCIPAL (SAN)</small><code>{sanLine(fen, thought.line)}</code><small className="wmk-uci-line">UCI: {thought.line.join(" ")}</small></div>
          </div>
        ) : <p className="wmk-engine-note">Inicializando Stockfish 19 Full e analisando...</p> :
        <p className="wmk-engine-note">A engine só é carregada quando você solicita a análise. O primeiro carregamento baixa aproximadamente 95 MiB.</p>}
    </section>
  );
}
