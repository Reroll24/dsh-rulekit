import type { AppState, TargetView } from '../shared/types.ts'

function withTarget(state: AppState, targetId: string, change: (target: TargetView) => TargetView): AppState {
  return {
    ...state,
    targets: state.targets.map((target) => target.id === targetId ? change({ ...target, members: target.members.map((item) => ({ ...item })) }) : target),
  }
}

export function optimisticAdd(state: AppState, targetId: string, ruleId: string, nowIso: string): AppState {
  return withTarget(state, targetId, (target) => ({
    ...target,
    members: target.members.some((item) => item.ruleId === ruleId)
      ? target.members
      : [...target.members, { ruleId, writeEnabled: true, addedAt: nowIso }],
    revision: target.revision + 1,
    updatedAt: nowIso,
  }))
}

export function optimisticToggle(state: AppState, targetId: string, ruleId: string, writeEnabled: boolean, nowIso: string): AppState {
  return withTarget(state, targetId, (target) => ({
    ...target,
    members: target.members.map((item) => item.ruleId === ruleId ? { ...item, writeEnabled } : item),
    revision: target.revision + 1,
    updatedAt: nowIso,
  }))
}

export function optimisticRemove(state: AppState, targetId: string, ruleId: string, nowIso: string): AppState {
  return withTarget(state, targetId, (target) => ({
    ...target,
    members: target.members.filter((item) => item.ruleId !== ruleId),
    revision: target.revision + 1,
    updatedAt: nowIso,
  }))
}

/** Undo of a removal restores the member with its prior write switch, including paused. */
export function optimisticRestoreMember(state: AppState, targetId: string, ruleId: string, writeEnabled: boolean, nowIso: string): AppState {
  return withTarget(state, targetId, (target) => ({
    ...target,
    members: target.members.some((item) => item.ruleId === ruleId)
      ? target.members.map((item) => item.ruleId === ruleId ? { ...item, writeEnabled } : item)
      : [...target.members, { ruleId, writeEnabled, addedAt: nowIso }],
    revision: target.revision + 1,
    updatedAt: nowIso,
  }))
}
