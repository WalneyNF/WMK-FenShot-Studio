import { useEffect, useState } from "react";
import { scoreText, watch, type Thought } from "./read/engine";

export function EngineAnalysis({ fen, disabled }: { fen: string; disabled: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const [thought, setThought] = useState<Thought | null>(null);
  useEffect(() => {
    setThought(null);
    if (!enabled || disabled) return;
    return watch(fen, setThought);
  }, [fen, enabled, disabled]);
  return (
    <section className="wmk-engine" aria-label="Análise Stockfish">
      <div className="wmk-engine-head">
        <div>
          <strong>WMK Engine Analysis</strong>
          <small>Stockfish 19 · WASM Full · execução local no navegador</small>
        </div>
        <button type="button" className="btn btn-primary" disabled={disabled} onClick={() => setEnabled((v) => !v)}>
          {enabled ? "Parar análise" : "Analisar posição"}
        </button>
      </div>
      {disabled ? <p className="wmk-engine-note">Corrija a posição antes de analisar: o FEN atual não é válido.</p> :
        enabled ? thought ? (
          <div className="wmk-engine-result">
            <div className="wmk-engine-score"><span>{scoreText(thought)}</span><small>avaliação · profundidade {thought.depth}</small></div>
            <div className="wmk-engine-pv"><small>VARIANTE PRINCIPAL</small><code>{thought.line.join(" ") || "Aguardando lances..."}</code></div>
          </div>
        ) : <p className="wmk-engine-note">Inicializando Stockfish 19 Full e analisando...</p> :
        <p className="wmk-engine-note">A engine só é carregada quando você solicita a análise. O primeiro carregamento baixa aproximadamente 95 MB.</p>}
    </section>
  );
}
