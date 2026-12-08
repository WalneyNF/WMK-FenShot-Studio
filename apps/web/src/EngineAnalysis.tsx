import { useEffect, useState } from "react";
import { Chess } from "chess.js";
import { scoreText, watch, type Thought } from "./read/engine";
import { useT } from "./i18n";

function sanLine(fen: string, moves: string[], waiting: string): string {
  try {
    const chess = new Chess(fen);
    const san: string[] = [];
    for (const uci of moves) {
      const from = uci.slice(0, 2), to = uci.slice(2, 4), promotion = uci[4] as "q" | "r" | "b" | "n" | undefined;
      const move = chess.move({ from, to, ...(promotion ? { promotion } : {}) });
      if (!move) break;
      san.push(move.san);
    }
    return san.join(" ") || waiting;
  } catch { return moves.join(" "); }
}

export function EngineAnalysis({ fen, disabled }: { fen: string; disabled: boolean }) {
  const t = useT();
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
    <section className="wmk-engine" aria-label={t("engineTitle")}>
      <div className="wmk-engine-head">
        <div><strong>{t("engineTitle")}</strong><small>{t("engineSubtitle")}</small></div>
        <button type="button" className="btn btn-primary" disabled={disabled} onClick={() => setEnabled((v) => !v)}>{enabled ? t("engineStop") : t("engineAnalyze")}</button>
      </div>
      {disabled ? <p className="wmk-engine-note">{t("engineInvalid")}</p> :
        enabled ? thought ? (
          <div className="wmk-engine-result">
            <div className="wmk-engine-score"><span>{scoreText(thought)}</span><small>{t("engineEvaluation")} · {t("engineDepth")} {thought.depth}</small></div>
            <div className="wmk-engine-pv"><small>{t("engineMainLine")}</small><code>{sanLine(fen, thought.line, t("engineWaiting"))}</code><small className="wmk-uci-line">UCI: {thought.line.join(" ")}</small></div>
          </div>
        ) : <p className="wmk-engine-note">{t("engineInitializing")}</p> :
        <p className="wmk-engine-note">A engine só é carregada quando você solicita a análise. O primeiro carregamento baixa aproximadamente 95 MiB.</p>}
    </section>
  );
}
