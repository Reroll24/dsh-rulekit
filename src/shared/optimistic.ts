import type { AppState, TargetView } from './types.ts'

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

/** Undo of a removal restores the member at its prior slot with its prior write switch. */
export function optimisticRestoreMember(
  state: AppState,
  targetId: string,
  ruleId: string,
  writeEnabled: boolean,
  nowIso: string,
  position?: number,
): AppState {
  return withTarget(state, targetId, (target) => {
    let members
    if (target.members.some((item) => item.ruleId === ruleId)) {
      members = target.members.map((item) => item.ruleId === ruleId ? { ...item, writeEnabled } : item)
    } else {
      members = [...target.members]
      const at = Math.max(0, Math.min(members.length, Math.trunc(position ?? members.length)))
      members.splice(at, 0, { ruleId, writeEnabled, addedAt: nowIso })
    }
    return {
      ...target,
      members,
      revision: target.revision + 1,
      updatedAt: nowIso,
    }
  })
}

/**
 * Reorder a subset of members in place. Listed members are redistributed over
 * the slots they already occupy, so members hidden behind global inheritance
 * keep their original positions.
 */
export function optimisticReorder(state: AppState, targetId: string, ruleIds: readonly string[], nowIso: string): AppState {
  return withTarget(state, targetId, (target) => {
    const byId = new Map(target.members.map((item) => [item.ruleId, item]))
    const listed = new Set(ruleIds)
    if (listed.size !== ruleIds.length || ruleIds.some((id) => !byId.has(id))) return target
    let cursor = 0
    const members = target.members.map((item) => listed.has(item.ruleId) ? byId.get(ruleIds[cursor++]!)! : item)
    if (members.every((item, index) => item === target.members[index])) return target
    return {
      ...target,
      members,
      revision: target.revision + 1,
      updatedAt: nowIso,
    }
  })
}
