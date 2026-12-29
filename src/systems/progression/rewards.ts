import type { AttributesMap } from "../../types/user";
import type { RewardSystemState } from "../../types/reward";

function makeRewardId(): string {
  return `reward-claim-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`;
}

export function advanceRewardMilestones(
  rewardSystem: RewardSystemState,
  next: AttributesMap,
  createdAt: string
): RewardSystemState {
  const pendingClaims = [...rewardSystem.pendingClaims];
  const lists = rewardSystem.lists.map((list) => {
    const attributeRules = list.attributeRules.map((rule) => {
      const highWaterMark = Math.max(rule.highWaterMark, next[rule.attribute]);
      const previousMilestone = Math.max(
        0,
        Math.floor((rule.highWaterMark - rule.baseline) / rule.gap + 1e-9)
      );
      const currentMilestone = Math.max(
        0,
        Math.floor((highWaterMark - rule.baseline) / rule.gap + 1e-9)
      );
      for (let milestone = previousMilestone + 1; milestone <= currentMilestone; milestone += 1) {
        pendingClaims.push({
          id: makeRewardId(),
          listId: list.id,
          attribute: rule.attribute,
          milestone,
          createdAt,
        });
      }
      return { ...rule, highWaterMark };
    });
    return { ...list, attributeRules };
  });

  return { ...rewardSystem, lists, pendingClaims };
}