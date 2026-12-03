export type AttributeKey = "STR" | "INT" | "DEX" | "WIS" | "FIN";

export type RankTier = "E" | "D" | "C" | "B" | "A" | "S";

export type BodyModel = "masculine" | "feminine";

export type AttributesMap = Record<AttributeKey, number>;

export interface VitalityState {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  lastActivityAt: number; // timestamp em ms
}

export interface UserStatusState {
  attributes: AttributesMap;
  vitality: VitalityState;
  bodyModel?: BodyModel | null;
}