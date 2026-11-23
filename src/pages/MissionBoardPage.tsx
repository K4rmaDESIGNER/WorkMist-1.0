import React, { useMemo, useRef, useState } from "react";
import { useUserStore } from "../store/useUserStore";
import type { MissionItem, PinColor } from "../types/mission";
import type { AttributeKey } from "../types/user";

interface MissionBoardPageProps {
  onBack: () => void;
}

const PIN_COLORS: Record<PinColor, string> = {
  red: "#cf4b40",
  blue: "#4b8ac6",
  green: "#5b9c68",
  yellow: "#d8ad3d",
  purple: "#9b6db1",
  orange: "#d98243",
};

const ATTRIBUTES: Array<{ key: AttributeKey; label: string }> = [
  { key: "STR", label: "Força física" },
  { key: "INT", label: "Inteligência" },
  { key: "DEX", label: "Resistência" },
  { key: "WIS", label: "Sabedoria" },
  { key: "FIN", label: "Financeiro" },
];

const STRING_COLORS = ["#c0392b", "#2471a3", "#239b56", "#d4ac0d", "#884ea0", "#d35400"];

function makeId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`;
}

function toLocalDateTime(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function fromLocalDateTime(value: string): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function formatDateTime(value?: string): string {
  if (!value) return "Não definido";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Data inválida";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export const MissionBoardPage: React.FC<MissionBoardPageProps> = ({ onBack }) => {
  const activeMissions = useUserStore((state) => state.data.worldY.missions.active);
  const archive = useUserStore((state) => state.data.worldY.missions.archive);
  const strings = useUserStore((state) => state.data.worldY.missions.strings);
  const addMission = useUserStore((state) => state.addMission);
  const updateMission = useUserStore((state) => state.updateMission);
  const resolveMission = useUserStore((state) => state.resolveMission);
  const removeMission = useUserStore((state) => state.removeMission);
  const addMissionString = useUserStore((state) => state.addMissionString);
  const removeMissionString = useUserStore((state) => state.removeMissionString);

  const [view, setView] = useState<"board" | "archive">("board");
  const [missionFormOpen, setMissionFormOpen] = useState(false);
  const [editingMissionId, setEditingMissionId] = useState<string | null>(null);
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(null);
  const [isLinking, setIsLinking] = useState(false);
  const [linkSourceId, setLinkSourceId] = useState<string | null>(null);
  const [linkColor, setLinkColor] = useState(STRING_COLORS[0]);
  const [missionTitle, setMissionTitle] = useState("");
  const [missionDescription, setMissionDescription] = useState("");
  const [missionPinColor, setMissionPinColor] = useState<PinColor>("yellow");
  const [missionStartAt, setMissionStartAt] = useState("");
  const [missionDeadlineAt, setMissionDeadlineAt] = useState("");
  const [rewardAttribute, setRewardAttribute] = useState<AttributeKey>("STR");
  const [rewardAmount, setRewardAmount] = useState("0.10");
  const [formError, setFormError] = useState<string | null>(null);
  const [dragPosition, setDragPosition] = useState<{ id: string; x: number; y: number } | null>(null);
  const [draggingMissionId, setDraggingMissionId] = useState<string | null>(null);
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    initialX: number;
    initialY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const selectedMission = useMemo(
    () => [...activeMissions, ...archive].find((mission) => mission.id === selectedMissionId) ?? null,
    [activeMissions, archive, selectedMissionId]
  );

  const openNewMission = () => {
    setEditingMissionId(null);
    setMissionTitle("");
    setMissionDescription("");
    setMissionPinColor("yellow");
    setMissionStartAt("");
    setMissionDeadlineAt("");
    setRewardAttribute("STR");
    setRewardAmount("0.10");
    setFormError(null);
    setMissionFormOpen(true);
  };

  const openEditMission = (mission: MissionItem) => {
    setEditingMissionId(mission.id);
    setMissionTitle(mission.title);
    setMissionDescription(mission.description);
    setMissionPinColor(mission.pinColor);
    setMissionStartAt(toLocalDateTime(mission.startAt));
    setMissionDeadlineAt(toLocalDateTime(mission.deadlineAt));
    setRewardAttribute(mission.rewardAttribute);
    setRewardAmount(String(mission.rewardAmount));
    setFormError(null);
    setSelectedMissionId(null);
    setMissionFormOpen(true);
  };

  const saveMission = (event: React.FormEvent) => {
    event.preventDefault();
    const title = missionTitle.trim();
    const description = missionDescription.trim();
    const amount = Number(rewardAmount.replace(",", "."));
    if (!title || !description || !Number.isFinite(amount) || amount < 0.1 || amount > 10) {
      setFormError("Informe nome e descrição e uma recompensa entre 0,1 e 10 pontos.");
      return;
    }

    const startAt = fromLocalDateTime(missionStartAt);
    const deadlineAt = fromLocalDateTime(missionDeadlineAt);
    if (startAt && deadlineAt && new Date(deadlineAt) < new Date(startAt)) {
      setFormError("O prazo final não pode ser anterior ao início.");
      return;
    }

    const existing = activeMissions.find((mission) => mission.id === editingMissionId);
    const mission: MissionItem = {
      id: existing?.id ?? makeId("mission"),
      title,
      description,
      pinColor: missionPinColor,
      x: existing?.x ?? 70 + (activeMissions.length % 4) * 300,
      y: existing?.y ?? 80 + Math.floor(activeMissions.length / 4) * 240,
      startAt,
      deadlineAt,
      rewardAttribute,
      rewardAmount: amount,
      status: "active",
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };

    if (existing) updateMission(mission);
    else addMission(mission);
    setMissionFormOpen(false);
  };

  const onCardPointerDown = (event: React.PointerEvent<HTMLElement>, mission: MissionItem) => {
    if (isLinking || (event.target as HTMLElement).closest("button")) return;
    suppressClickRef.current = false;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      id: mission.id,
      startX: event.clientX,
      startY: event.clientY,
      initialX: mission.x,
      initialY: mission.y,
      moved: false,
    };
    setDraggingMissionId(mission.id);
  };

  const onCardPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    if (!drag.moved) return;
    setDragPosition({
      id: drag.id,
      x: Math.max(12, drag.initialX + dx),
      y: Math.max(12, drag.initialY + dy),
    });
  };

  const finishCardDrag = () => {
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.moved && dragPosition?.id === drag.id) {
      const mission = activeMissions.find((item) => item.id === drag.id);
      if (mission) updateMission({ ...mission, x: dragPosition.x, y: dragPosition.y });
      suppressClickRef.current = true;
    }
    dragRef.current = null;
    setDraggingMissionId(null);
    setDragPosition(null);
  };

  const onMissionClick = (mission: MissionItem) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (!isLinking) {
      setSelectedMissionId(mission.id);
      return;
    }
    if (!linkSourceId) {
      setLinkSourceId(mission.id);
      return;
    }
    if (linkSourceId === mission.id) {
      setLinkSourceId(null);
      return;
    }
    addMissionString({
      id: makeId("string"),
      fromMissionId: linkSourceId,
      toMissionId: mission.id,
      color: linkColor,
    });
    setLinkSourceId(null);
    setIsLinking(false);
  };

  const visibleStrings = strings.filter(
    (link) =>
      activeMissions.some((mission) => mission.id === link.fromMissionId) &&
      activeMissions.some((mission) => mission.id === link.toMissionId)
  );

  return (
    <main className="wm-mission-page">
      <header className="wm-mission-header">
        <button type="button" className="wm-small-back" onClick={onBack}>← Guilda</button>
        <div>
          <span className="wm-eyebrow">Guilda</span>
          <h2>Quadro de Missões</h2>
        </div>
        <button type="button" className="wm-mission-create" onClick={openNewMission}>+ Nova missão</button>
      </header>

      <nav className="wm-mission-tabs" aria-label="Quadro de missões e fichário">
        <button type="button" className={view === "board" ? "is-active" : ""} onClick={() => setView("board")}>
          Mural <span>{activeMissions.length}</span>
        </button>
        <button type="button" className={view === "archive" ? "is-active" : ""} onClick={() => setView("archive")}>
          Fichário <span>{archive.length}</span>
        </button>
      </nav>

      {view === "board" ? (
        <>
          <div className="wm-mission-toolbar">
            <button
              type="button"
              className={isLinking ? "is-active" : ""}
              onClick={() => {
                setIsLinking((value) => !value);
                setLinkSourceId(null);
              }}
            >
              {isLinking ? "Cancelar barbante" : "Ligar missões"}
            </button>
            {isLinking && (
              <>
                <span>Cor do barbante</span>
                <div className="wm-string-colors">
                  {STRING_COLORS.map((color) => (
                    <button
                      type="button"
                      key={color}
                      className={linkColor === color ? "is-selected" : ""}
                      style={{ background: color }}
                      onClick={() => setLinkColor(color)}
                      aria-label={`Escolher barbante ${color}`}
                    />
                  ))}
                </div>
                <span className="wm-link-instruction">
                  {linkSourceId ? "Selecione outra missão." : "Selecione a primeira missão."}
                </span>
              </>
            )}
          </div>

          <div className="wm-mission-board-scroll">
            <div className="wm-mission-board">
              <svg className="wm-mission-strings" viewBox="0 0 1800 1100" aria-hidden="true">
                {visibleStrings.map((link) => {
                  const from = activeMissions.find((mission) => mission.id === link.fromMissionId);
                  const to = activeMissions.find((mission) => mission.id === link.toMissionId);
                  if (!from || !to) return null;
                  const x1 = from.x + 137;
                  const y1 = from.y + 92;
                  const x2 = to.x + 137;
                  const y2 = to.y + 92;
                  const curveY = Math.min(y1, y2) - 25;
                  return (
                    <g key={link.id} className="wm-mission-string-group">
                      <path d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${curveY} ${x2} ${y2}`} stroke={link.color} />
                      <path
                        className="wm-mission-string-highlight"
                        d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${curveY} ${x2} ${y2}`}
                      />
                      <path
                        className="wm-string-hit-area"
                        d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${curveY} ${x2} ${y2}`}
                        onClick={() => removeMissionString(link.id)}
                      />
                    </g>
                  );
                })}
              </svg>

              {activeMissions.map((mission) => (
                <article
                  key={mission.id}
                  className={[
                    "wm-mission-note",
                    `pin-${mission.pinColor}`,
                    selectedMissionId === mission.id ? "is-selected" : "",
                    linkSourceId === mission.id ? "is-link-source" : "",
                    isLinking ? "is-link-target" : "",
                  ].join(" ")}
                  style={{
                    left: dragPosition?.id === mission.id ? dragPosition.x : mission.x,
                    top: dragPosition?.id === mission.id ? dragPosition.y : mission.y,
                    zIndex: draggingMissionId === mission.id ? 8 : 2,
                  }}
                  onPointerDown={(event) => onCardPointerDown(event, mission)}
                  onPointerMove={onCardPointerMove}
                  onPointerUp={finishCardDrag}
                  onPointerCancel={finishCardDrag}
                  onClick={() => onMissionClick(mission)}
                >
                  <span className="wm-mission-pin" aria-hidden="true" />
                  <h3>{mission.title}</h3>
                  <p>{mission.description}</p>
                  {mission.deadlineAt && (
                    <small className="wm-mission-deadline">Prazo: {formatDateTime(mission.deadlineAt)}</small>
                  )}
                  <span className="wm-mission-reward">
                    +{mission.rewardAmount.toFixed(2)} {mission.rewardAttribute}
                  </span>
                </article>
              ))}

              {activeMissions.length === 0 && (
                <div className="wm-empty-board">
                  <span>✦</span>
                  <h3>O mural está vazio</h3>
                  <p>Crie sua primeira missão para começar.</p>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <section className="wm-mission-archive">
          {archive.length === 0 ? (
            <div className="wm-empty-board">
              <span>▤</span>
              <h3>O fichário está vazio</h3>
              <p>Missões concluídas, fracassadas ou vencidas aparecerão aqui.</p>
            </div>
          ) : (
            archive.map((mission) => (
              <button
                type="button"
                key={mission.id}
                className={`wm-archive-card is-${mission.status}`}
                onClick={() => setSelectedMissionId(mission.id)}
              >
                <span className="wm-archive-status">
                  {mission.status === "completed" ? "Concluída" : "Fracassada"}
                  {mission.autoExpired ? " • Prazo vencido" : ""}
                </span>
                <strong>{mission.title}</strong>
                <span>{formatDateTime(mission.resolvedAt)}</span>
              </button>
            ))
          )}
        </section>
      )}

      {missionFormOpen && (
        <div className="wm-mission-modal-backdrop" onClick={() => setMissionFormOpen(false)}>
          <form
            className="wm-mission-form"
            onSubmit={saveMission}
            onClick={(event) => event.stopPropagation()}
          >
            <h2>{editingMissionId ? "Editar missão" : "Nova missão"}</h2>
            <label>Nome da missão
              <input value={missionTitle} onChange={(event) => setMissionTitle(event.target.value)} required autoFocus />
            </label>
            <label>Descrição
              <textarea value={missionDescription} onChange={(event) => setMissionDescription(event.target.value)} required />
            </label>
            <div className="wm-mission-form-row">
              <label>Data e horário de início
                <input type="datetime-local" value={missionStartAt} onChange={(event) => setMissionStartAt(event.target.value)} />
              </label>
              <label>Prazo final
                <input type="datetime-local" value={missionDeadlineAt} onChange={(event) => setMissionDeadlineAt(event.target.value)} />
              </label>
            </div>
            <div className="wm-mission-form-row">
              <label>Atributo de recompensa
                <select value={rewardAttribute} onChange={(event) => setRewardAttribute(event.target.value as AttributeKey)}>
                  {ATTRIBUTES.map((attribute) => <option key={attribute.key} value={attribute.key}>{attribute.label} ({attribute.key})</option>)}
                </select>
              </label>
              <label>Quantidade de pontos (0,1–10)
                <input
                  type="number"
                  min="0.1"
                  max="10"
                  step="0.1"
                  value={rewardAmount}
                  onChange={(event) => setRewardAmount(event.target.value)}
                  required
                />
              </label>
            </div>
            <fieldset className="wm-pin-picker">
              <legend>Alfinete</legend>
              {(Object.keys(PIN_COLORS) as PinColor[]).map((color) => (
                <button
                  type="button"
                  key={color}
                  className={missionPinColor === color ? "is-selected" : ""}
                  style={{ background: PIN_COLORS[color] }}
                  onClick={() => setMissionPinColor(color)}
                  aria-label={`Alfinete ${color}`}
                />
              ))}
            </fieldset>
            {formError && <p className="wm-mission-form-error" role="alert">{formError}</p>}
            <div className="wm-mission-form-actions">
              <button type="button" onClick={() => setMissionFormOpen(false)}>Cancelar</button>
              <button type="submit">{editingMissionId ? "Salvar alterações" : "Adicionar ao mural"}</button>
            </div>
          </form>
        </div>
      )}

      {selectedMission && (
        <div className="wm-mission-modal-backdrop" onClick={() => setSelectedMissionId(null)}>
          <section
            className="wm-mission-details"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="wm-mission-detail-title"
          >
            <button className="wm-modal-close" type="button" onClick={() => setSelectedMissionId(null)}>×</button>
            <span className={`wm-detail-status is-${selectedMission.status}`}>
              {selectedMission.status === "active" ? "Em andamento" : selectedMission.status === "completed" ? "Concluída" : "Fracassada"}
              {selectedMission.autoExpired ? " • Prazo vencido" : ""}
            </span>
            <h2 id="wm-mission-detail-title">{selectedMission.title}</h2>
            <p className="wm-mission-description">{selectedMission.description}</p>
            <dl>
              <div><dt>Início</dt><dd>{formatDateTime(selectedMission.startAt)}</dd></div>
              <div><dt>Prazo final</dt><dd>{formatDateTime(selectedMission.deadlineAt)}</dd></div>
              <div><dt>Recompensa</dt><dd>{selectedMission.rewardAmount.toFixed(2)} {selectedMission.rewardAttribute}</dd></div>
              <div><dt>Entrega final</dt><dd>{formatDateTime(selectedMission.resolvedAt)}</dd></div>
            </dl>
            {selectedMission.status === "active" ? (
              <div className="wm-mission-form-actions">
                <button type="button" onClick={() => openEditMission(selectedMission)}>Editar</button>
                <button type="button" onClick={() => {
                  resolveMission(selectedMission.id, "failed");
                  setSelectedMissionId(null);
                }}>Marcar fracassada</button>
                <button type="button" className="wm-mission-complete" onClick={() => {
                  resolveMission(selectedMission.id, "completed");
                  setSelectedMissionId(null);
                }}>Concluir missão</button>
                <button type="button" className="wm-mission-delete" onClick={() => {
                  removeMission(selectedMission.id);
                  setSelectedMissionId(null);
                }}>Excluir</button>
              </div>
            ) : (
              <div className="wm-mission-form-actions">
                <button type="button" className="wm-mission-delete" onClick={() => {
                  removeMission(selectedMission.id);
                  setSelectedMissionId(null);
                }}>Excluir do fichário</button>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
};
