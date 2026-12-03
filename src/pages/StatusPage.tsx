import React, { useState } from "react";
import { useUserStore } from "../store/useUserStore";
import { ATTRIBUTE_LABELS } from "../systems/progression/attributes";
import {
  calculateAttributeAverage,
  calculateRankFromAttributes,
} from "../systems/progression/ranks";
import { getDynamicRadarScale } from "../systems/progression/attributes";

interface StatusPageProps {
  onBack: () => void;
}

const ATTRIBUTE_ORDER = ["STR", "INT", "DEX", "WIS", "FIN"] as const;

export const StatusPage: React.FC<StatusPageProps> = ({ onBack }) => {
  const attributes = useUserStore((state) => state.data.userStatus.attributes);
  const vitality = useUserStore((state) => state.data.userStatus.vitality);
  const bodyModel = useUserStore((state) => state.data.userStatus.bodyModel ?? null);
  const setBodyModel = useUserStore((state) => state.setBodyModel);
  const applyNap = useUserStore((state) => state.applyNap);
  const [napMinutes, setNapMinutes] = useState("30");
  const [napMessage, setNapMessage] = useState("");

  const { rank, nextRank, nextRankThreshold } = calculateRankFromAttributes(attributes);
  const average = calculateAttributeAverage(attributes);
  const scale = getDynamicRadarScale(attributes);
  const centerX = 210;
  const centerY = 164;
  const radius = 108;
  const angleFor = (index: number) => -Math.PI / 2 + (index * Math.PI * 2) / ATTRIBUTE_ORDER.length;
  const pointFor = (index: number, ratio: number) => ({
    x: centerX + Math.cos(angleFor(index)) * radius * ratio,
    y: centerY + Math.sin(angleFor(index)) * radius * ratio,
  });
  const radarPoints = ATTRIBUTE_ORDER.map((key, index) => {
    const value = Math.max(0, attributes[key]);
    return pointFor(index, Math.min(1, value / scale));
  });
  const polygonPoints = radarPoints.map((point) => `${point.x},${point.y}`).join(" ");

  const hpPercent = vitality.maxHp > 0
    ? Math.max(0, Math.min(100, (vitality.hp / vitality.maxHp) * 100))
    : 0;
  const staminaPercent = vitality.maxStamina > 0
    ? Math.max(0, Math.min(100, (vitality.stamina / vitality.maxStamina) * 100))
    : 0;

  const handleNap = (event: React.FormEvent) => {
    event.preventDefault();
    const minutes = Number(napMinutes);
    if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 720) {
      setNapMessage("Informe um período entre 1 e 720 minutos.");
      return;
    }
    applyNap(minutes);
    setNapMessage(`Soneca de ${minutes} min registrada.`);
  };

  return (
    <main className="wm-status-page">
      <header className="wm-status-header">
        <button type="button" className="wm-small-back" onClick={onBack}>← Insight</button>
        <div>
          <span className="wm-eyebrow">Insight</span>
          <h2>Status</h2>
        </div>
        <div className="wm-status-rank-badge">
          <span>Rank</span>
          <strong>{rank}</strong>
        </div>
      </header>

      <section className="wm-attribute-grid" aria-label="Atributos">
        {ATTRIBUTE_ORDER.map((key) => (
          <article className={`wm-attribute-card attr-${key.toLowerCase()}`} key={key}>
            <span>{ATTRIBUTE_LABELS[key].short}</span>
            <strong>{ATTRIBUTE_LABELS[key].name}</strong>
            <output>{attributes[key].toFixed(2)}</output>
          </article>
        ))}
      </section>

      <section className="wm-status-overview">
        <article className="wm-status-panel wm-radar-panel">
          <div className="wm-status-panel-heading">
            <div>
              <span className="wm-eyebrow">Seu rank</span>
              <strong className="wm-radar-rank-value">{rank}</strong>
            </div>
            <span className="wm-average-badge">Média {average.toFixed(2)}</span>
          </div>
          <svg
            className="wm-radar-chart"
            viewBox="0 0 420 330"
            role="img"
            aria-label={`Radar de atributos. Rank ${rank}, média ${average.toFixed(2)}.`}
          >
            {[0.25, 0.5, 0.75, 1].map((ratio) => (
              <polygon
                key={ratio}
                points={ATTRIBUTE_ORDER.map((_, index) => {
                  const point = pointFor(index, ratio);
                  return `${point.x},${point.y}`;
                }).join(" ")}
                className="wm-radar-grid"
              />
            ))}
            {ATTRIBUTE_ORDER.map((key, index) => {
              const outer = pointFor(index, 1);
              const label = pointFor(index, 1.29);
              const anchor = label.x < centerX - 18 ? "end" : label.x > centerX + 18 ? "start" : "middle";
              return (
                <g key={key}>
                  <line x1={centerX} y1={centerY} x2={outer.x} y2={outer.y} className="wm-radar-axis" />
                  <text x={label.x} y={label.y} textAnchor={anchor} className="wm-radar-label">
                    {ATTRIBUTE_LABELS[key].short}
                  </text>
                  <text x={label.x} y={label.y + 16} textAnchor={anchor} className="wm-radar-value">
                    {attributes[key].toFixed(2)}
                  </text>
                </g>
              );
            })}
            <polygon points={polygonPoints} className="wm-radar-data" />
          </svg>
          <p className="wm-radar-scale">Escala dinâmica: 0–{scale.toFixed(1)}</p>
        </article>

        <article className="wm-status-panel wm-vitality-panel">
          <div className="wm-status-panel-heading">
            <div>
              <span className="wm-eyebrow">Recursos atuais</span>
              <h3>Vitalidade</h3>
            </div>
            <span className="wm-vitality-recovery">Recupera após 1h sem missão ou treino</span>
          </div>

          <div className="wm-vitality-bar-group">
            <div className="wm-vitality-bar-label">
              <strong>HP</strong>
              <span>{vitality.hp.toFixed(0)} / {vitality.maxHp}</span>
            </div>
            <div
              className="wm-vitality-track"
              role="progressbar"
              aria-label="Pontos de vida"
              aria-valuenow={vitality.hp}
              aria-valuemin={0}
              aria-valuemax={vitality.maxHp}
            >
              <span
                className={`is-hp${hpPercent <= 25 ? " is-critical" : ""}`}
                style={{ width: `${hpPercent}%` }}
              />
            </div>
          </div>

          <div className="wm-vitality-bar-group">
            <div className="wm-vitality-bar-label">
              <strong>Vigor (Stamina)</strong>
              <span>{vitality.stamina.toFixed(0)} / {vitality.maxStamina}</span>
            </div>
            <div
              className="wm-vitality-track"
              role="progressbar"
              aria-label="Vigor"
              aria-valuenow={vitality.stamina}
              aria-valuemin={0}
              aria-valuemax={vitality.maxStamina}
            >
              <span className="is-stamina" style={{ width: `${staminaPercent}%` }} />
            </div>
          </div>

          <form className="wm-nap-form" onSubmit={handleNap}>
            <h4>Soneca</h4>
            <p>A cada minuto: +0,25 HP e +0,40 de vigor.</p>
            <div>
              <label htmlFor="wm-nap-minutes">Tempo dormido</label>
              <input
                id="wm-nap-minutes"
                type="number"
                min="1"
                max="720"
                step="1"
                value={napMinutes}
                onChange={(event) => setNapMinutes(event.target.value)}
              />
              <span>min</span>
              <button type="submit">Registrar soneca</button>
            </div>
            {napMessage && <output>{napMessage}</output>}
          </form>

          {nextRank && nextRankThreshold !== null && (
            <p className="wm-next-rank">
              Próximo rank: <strong>{nextRank}</strong> • média {nextRankThreshold.toFixed(0)}
            </p>
          )}
          {!nextRank && <p className="wm-next-rank">Rank máximo alcançado.</p>}
        </article>
      </section>

      <section className="wm-status-panel wm-body-profile-panel" aria-labelledby="wm-body-profile-heading">
        <div>
          <span className="wm-eyebrow">Personalização do Santuário</span>
          <h3 id="wm-body-profile-heading">Modelo corporal</h3>
          <p>Escolha a aparência do mapa muscular. Esta opção só altera o modelo exibido, não seus atributos.</p>
        </div>
        <div className="wm-body-profile-control">
          <label htmlFor="wm-body-model">Configuração corporal</label>
          <select
            id="wm-body-model"
            value={bodyModel ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              if (value === "" || value === "masculine" || value === "feminine") {
                setBodyModel(value || null);
              }
            }}
          >
            <option value="">Não selecionado</option>
            <option value="masculine">Masculino</option>
            <option value="feminine">Feminino</option>
          </select>
        </div>
      </section>

    </main>
  );
};
