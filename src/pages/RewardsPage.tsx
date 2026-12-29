import React, { useState } from "react";
import { ArrowLeft, Gift, Plus, RotateCcw, Save, Sparkles, Trash2 } from "lucide-react";
import { useUserStore } from "../store/useUserStore";
import type {
  RewardAttributeRule,
  RewardInventoryEntry,
  RewardItem,
  RewardList,
} from "../types/reward";
import type { AttributeKey } from "../types/user";

interface RewardsPageProps {
  onBack: () => void;
}

const ATTRIBUTES: Array<{ key: AttributeKey; label: string }> = [
  { key: "STR", label: "Força" },
  { key: "INT", label: "Inteligência" },
  { key: "DEX", label: "Destreza" },
  { key: "WIS", label: "Sabedoria" },
  { key: "FIN", label: "Financeiro" },
];
const EMPTY_LISTS: RewardList[] = [];
const EMPTY_INVENTORY: RewardInventoryEntry[] = [];

function makeId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`;
}

export const RewardsPage: React.FC<RewardsPageProps> = ({ onBack }) => {
  const rewards = useUserStore((state) => state.data.worldZ?.rewards);
  const attributes = useUserStore((state) => state.data.userStatus.attributes);
  const saveRewardList = useUserStore((state) => state.saveRewardList);
  const removeRewardList = useUserStore((state) => state.removeRewardList);
  const drawReward = useUserStore((state) => state.drawReward);
  const resetRewardCycle = useUserStore((state) => state.resetRewardCycle);
  const lists = rewards?.lists ?? EMPTY_LISTS;
  const [selectedListId, setSelectedListId] = useState<string | null>(lists[0]?.id ?? null);
  const [editing, setEditing] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [items, setItems] = useState<RewardItem[]>([]);
  const [newItemName, setNewItemName] = useState("");
  const [rules, setRules] = useState<Array<Pick<RewardAttributeRule, "attribute" | "gap">>>([]);
  const [error, setError] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [revealedRewardId, setRevealedRewardId] = useState<string | null>(null);
  const selectedList = lists.find((list) => list.id === selectedListId) ?? null;
  const inventory = rewards?.inventory ?? EMPTY_INVENTORY;
  const history = rewards?.history ?? [];
  const claims = (rewards?.pendingClaims ?? []).filter((claim) => claim.listId === selectedList?.id);
  const drawnCount = selectedList?.drawnItemIds.length ?? 0;
  const availableCount = Math.max(0, (selectedList?.items.length ?? 0) - drawnCount);

  const startNewList = () => {
    const id = makeId("reward-list");
    setSelectedListId(id);
    setDraftId(id);
    setName("");
    setItems([]);
    setRules([]);
    setError(null);
    setEditing(true);
  };

  const startEditing = () => {
    if (!selectedList) return;
    setDraftId(selectedList.id);
    setName(selectedList.name);
    setItems(selectedList.items);
    setRules(selectedList.attributeRules.map(({ attribute, gap }) => ({ attribute, gap })));
    setError(null);
    setEditing(true);
  };

  const saveList = () => {
    const normalizedName = name.trim();
    if (!normalizedName || !items.length || items.some((item) => !item.name.trim())) {
      setError("Informe um nome para a lista e pelo menos uma recompensa.");
      return;
    }
    if (rules.some((rule) => !Number.isFinite(rule.gap) || rule.gap <= 0)) {
      setError("Os intervalos de pontos devem ser maiores que zero.");
      return;
    }
    const id = draftId ?? selectedList?.id ?? makeId("reward-list");
    saveRewardList({
      id,
      name: normalizedName,
      items: items.map((item) => ({ ...item, name: item.name.trim() })),
      attributeRules: rules,
    });
    setSelectedListId(id);
    setDraftId(null);
    setEditing(false);
    setError(null);
  };

  const addItem = (event: React.FormEvent) => {
    event.preventDefault();
    const itemName = newItemName.trim();
    if (!itemName) return;
    setItems((current) => [...current, { id: makeId("reward"), name: itemName }]);
    setNewItemName("");
  };

  const toggleRule = (attribute: AttributeKey, enabled: boolean) => {
    setRules((current) => enabled
      ? [...current, { attribute, gap: 1 }]
      : current.filter((rule) => rule.attribute !== attribute));
  };

  const updateRuleGap = (attribute: AttributeKey, gap: number) => {
    setRules((current) => current.map((rule) =>
      rule.attribute === attribute ? { ...rule, gap } : rule
    ));
  };

  const runDraw = (claimId?: string) => {
    if (!selectedList || drawing) return;
    const result = drawReward(selectedList.id, claimId);
    if (!result) {
      setError("Não há cartas disponíveis. Reinicie o ciclo para sortear novamente.");
      return;
    }
    setError(null);
    setRevealedRewardId(result.itemId);
    setDrawing(true);
    window.setTimeout(() => setDrawing(false), 1450);
  };

  const deleteList = () => {
    if (!selectedList || !window.confirm(`Excluir a lista "${selectedList.name}"? O inventário e o histórico serão mantidos.`)) {
      return;
    }
    removeRewardList(selectedList.id);
    setSelectedListId(lists.find((list) => list.id !== selectedList.id)?.id ?? null);
    setEditing(false);
  };

  const restartCycle = () => {
    if (!selectedList || !window.confirm(
      "Virar todas as cartas para um novo ciclo? O inventário e o histórico não serão apagados."
    )) return;
    resetRewardCycle(selectedList.id);
    setRevealedRewardId(null);
  };

  const progressFor = (attribute: AttributeKey, rule: RewardAttributeRule) => {
    const current = Math.max(rule.highWaterMark, attributes[attribute]);
    const nextMilestone =
      Math.floor((rule.highWaterMark - rule.baseline) / rule.gap + 1e-9) + 1;
    const nextValue = rule.baseline + nextMilestone * rule.gap;
    return { current, nextValue };
  };

  return (
    <section className="wm-world-shell wm-rewards-page">
      <header className="wm-rewards-header">
        <button type="button" className="wm-rewards-back" onClick={onBack}>
          <ArrowLeft size={17} /> Insight
        </button>
        <div>
          <span className="wm-eyebrow">Progressão e recompensas</span>
          <h2><Gift size={24} /> Rewards</h2>
        </div>
        <button type="button" className="wm-reward-new-list" onClick={startNewList}>
          <Plus size={16} /> Nova lista
        </button>
      </header>

      <div className="wm-rewards-layout">
        <aside className="wm-reward-list-sidebar" aria-label="Listas de recompensas">
          <h3>Suas listas</h3>
          {lists.length === 0 && <p className="wm-reward-muted">Crie listas para começar a sortear.</p>}
          {lists.map((list) => (
            <button
              type="button"
              key={list.id}
              className={selectedListId === list.id ? "is-selected" : ""}
              onClick={() => {
                setSelectedListId(list.id);
                setEditing(false);
                setDraftId(null);
                setError(null);
                setRevealedRewardId(null);
                setDrawing(false);
              }}
            >
              <span>{list.name}</span>
              <small>{list.items.length} cartas · {list.drawnItemIds.length} sorteadas</small>
            </button>
          ))}
        </aside>

        <div className="wm-rewards-content">
          {editing ? (
            <section className="wm-reward-panel">
              <div className="wm-reward-panel-heading">
                <h3>{draftId && lists.some((list) => list.id === draftId) ? "Editar lista" : "Criar lista"}</h3>
                <button type="button" onClick={() => {
                  setEditing(false);
                  setDraftId(null);
                  if (!selectedList) setSelectedListId(lists[0]?.id ?? null);
                }}>Cancelar</button>
              </div>
              <label className="wm-reward-field">
                Nome da lista
                <input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} />
              </label>
              <div className="wm-reward-items-editor">
                <h4>Cartas de recompensa</h4>
                {items.map((item) => (
                  <div className="wm-reward-item-edit" key={item.id}>
                    <input
                      aria-label="Nome da recompensa"
                      value={item.name}
                      maxLength={100}
                      onChange={(event) => setItems((current) => current.map((entry) =>
                        entry.id === item.id ? { ...entry, name: event.target.value } : entry
                      ))}
                    />
                    <button type="button" aria-label={`Remover ${item.name}`} onClick={() =>
                      setItems((current) => current.filter((entry) => entry.id !== item.id))
                    }><Trash2 size={16} /></button>
                  </div>
                ))}
                <form className="wm-reward-add-item" onSubmit={addItem}>
                  <input
                    placeholder="Ex.: Uma hora livre"
                    value={newItemName}
                    onChange={(event) => setNewItemName(event.target.value)}
                    maxLength={100}
                  />
                  <button type="submit" aria-label="Adicionar recompensa"><Plus size={17} /></button>
                </form>
              </div>
              <div className="wm-reward-rules-editor">
                <h4>Desbloquear uma carta a cada intervalo</h4>
                <p>O intervalo começa a contar a partir da pontuação atual quando a regra é ativada.</p>
                {ATTRIBUTES.map((attribute) => {
                  const rule = rules.find((item) => item.attribute === attribute.key);
                  return (
                    <label className="wm-reward-rule-row" key={attribute.key}>
                      <input
                        type="checkbox"
                        checked={Boolean(rule)}
                        onChange={(event) => toggleRule(attribute.key, event.target.checked)}
                      />
                      <span>{attribute.label} ({attribute.key})</span>
                      {rule && (
                        <span className="wm-reward-gap">
                          a cada
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={rule.gap}
                            onChange={(event) => updateRuleGap(attribute.key, Number(event.target.value))}
                          />
                          pontos
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
              {error && <p className="wm-reward-error" role="alert">{error}</p>}
              <button type="button" className="wm-reward-primary" onClick={saveList}>
                <Save size={16} /> Salvar lista
              </button>
            </section>
          ) : selectedList ? (
            <>
              <section className="wm-reward-panel wm-reward-draw-panel">
                <div className="wm-reward-panel-heading">
                  <div>
                    <h3>{selectedList.name}</h3>
                    <p>{availableCount} de {selectedList.items.length} cartas ainda disponíveis</p>
                  </div>
                  <div className="wm-reward-actions">
                    <button type="button" onClick={startEditing}>Editar</button>
                    <button type="button" aria-label="Excluir lista" onClick={deleteList}><Trash2 size={16} /></button>
                  </div>
                </div>
                <div className={`wm-reward-card-stage${drawing ? " is-drawing" : ""}`}>
                  {selectedList.items.map((item, index) => {
                    const isRevealed = !drawing && revealedRewardId === item.id;
                    return (
                      <div
                        className={`wm-reward-card${isRevealed ? " is-revealed" : ""}${drawing ? " is-flipping" : ""}`}
                        key={item.id}
                        style={{ "--card-index": index } as React.CSSProperties}
                      >
                        <div className="wm-reward-card-inner">
                          <div className="wm-reward-card-back"><Sparkles size={23} /></div>
                          <div className="wm-reward-card-face">
                            <strong>{isRevealed ? item.name : "Carta revelada"}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {selectedList.items.length === 0 && <p>Adicione cartas à lista para começar.</p>}
                </div>
                {revealedRewardId && !drawing && (
                  <p className="wm-reward-result" role="status">
                    Recompensa sorteada: <strong>{selectedList.items.find((item) => item.id === revealedRewardId)?.name}</strong>
                  </p>
                )}
                <div className="wm-reward-draw-actions">
                  <button type="button" className="wm-reward-primary" disabled={availableCount === 0 || drawing} onClick={() => runDraw()}>
                    <Sparkles size={17} /> Sortear uma carta
                  </button>
                  {drawnCount > 0 && (
                    <button type="button" className="wm-reward-secondary" onClick={restartCycle}>
                      <RotateCcw size={16} /> Reiniciar ciclo
                    </button>
                  )}
                </div>
                {claims.length > 0 && (
                  <div className="wm-reward-claims">
                    <h4>Marcos de atributo liberados ({claims.length})</h4>
                    {claims.map((claim) => (
                      <div className="wm-reward-claim" key={claim.id}>
                        <span>{claim.attribute} alcançou o marco {claim.milestone}</span>
                        <button type="button" disabled={availableCount === 0 || drawing} onClick={() => runDraw(claim.id)}>
                          Resgatar carta
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {error && <p className="wm-reward-error" role="alert">{error}</p>}
              </section>

              <section className="wm-reward-panel">
                <h3>Marcos de atributos</h3>
                {selectedList.attributeRules.length === 0
                  ? <p className="wm-reward-muted">Esta lista não tem marcos automáticos configurados.</p>
                  : selectedList.attributeRules.map((rule) => {
                      const attribute = ATTRIBUTES.find((item) => item.key === rule.attribute)!;
                      const progress = progressFor(rule.attribute, rule);
                      return (
                        <div className="wm-reward-progress-row" key={rule.attribute}>
                          <span><strong>{attribute.label}</strong> · {progress.current.toFixed(2)} / {progress.nextValue.toFixed(2)}</span>
                          <small>1 carta a cada {rule.gap} pontos</small>
                        </div>
                      );
                    })}
              </section>

            </>
          ) : (
            <section className="wm-reward-empty">
              <Gift size={36} />
              <h3>Monte seu primeiro baralho</h3>
              <p>Adicione recompensas e defina quais atributos desbloqueiam cartas.</p>
              <button type="button" className="wm-reward-primary" onClick={startNewList}><Plus size={16} /> Criar lista</button>
            </section>
          )}
          <section className="wm-reward-panel">
            <h3>Inventário</h3>
            {inventory.length === 0
              ? <p className="wm-reward-muted">As recompensas recebidas aparecerão aqui.</p>
              : inventory.map((entry) => (
                  <div className="wm-reward-inventory-row" key={`${entry.listId}-${entry.itemId}`}>
                    <span>{entry.itemName}<small>{entry.listName}</small></span>
                    <strong>× {entry.quantity}</strong>
                  </div>
                ))}
          </section>
          <section className="wm-reward-panel">
            <h3>Histórico de sorteios</h3>
            {history.length === 0
              ? <p className="wm-reward-muted">Nenhum sorteio realizado ainda.</p>
              : history.slice(0, 12).map((entry) => (
                  <div className="wm-reward-history-row" key={entry.id}>
                    <span>{entry.itemName}<small>{entry.listName}</small></span>
                    <small>{entry.source === "manual" ? "Sorteio manual" : `Marco ${entry.attribute} · ${entry.milestone}`}</small>
                  </div>
                ))}
          </section>
        </div>
      </div>
    </section>
  );
};
