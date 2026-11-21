import type { AttributeKey, AttributesMap } from "../../types/user";

export const ATTRIBUTE_LABELS: Record<AttributeKey, { short: string; name: string }> = {
  STR: { short: "STR", name: "Força Física" },
  INT: { short: "INT", name: "Inteligência" },
  DEX: { short: "DEX", name: "Resistência" },
  WIS: { short: "WIS", name: "Sabedoria" },
  FIN: { short: "FIN", name: "Financeiro" },
};

export function applyAttributeDelta(
  attributes: AttributesMap,
  key: AttributeKey,
  delta: number
): AttributesMap {
  const current = attributes[key] ?? 1.0;
  const nextValue = Math.max(0, Number((current + delta).toFixed(2)));
  return {
    ...attributes,
    [key]: nextValue,
  };
}

export function getDynamicRadarScale(attributes: AttributesMap): number {
  const maxAttr = Math.max(...Object.values(attributes), 0);
  return Math.max(10, Number((maxAttr * 1.25).toFixed(1)));
}