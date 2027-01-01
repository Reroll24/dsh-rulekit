/**
 * Structural view of the DSH session list the root main slot receives through
 * the `useSessions` standard selector. Only the fields this plugin reads are
 * declared so older or newer DSH clients degrade gracefully.
 */
export interface SessionSummaryLike {
  readonly retainedBy?: Readonly<Record<string, number>>
}

export interface SessionListLike {
  readonly byId?: Readonly<Record<string, SessionSummaryLike | undefined>>
}

/**
 * Whether DSH currently holds a Session as its main-view selection.
 *
 * Selecting the rulekit main panel does not change the selected Session, so a
 * retained main-view Session is exactly what "return to the previous session"
 * can show. DSH's own root-scope title logic uses the same `mainView` count;
 * a summary without `retainedBy` (older clients) simply reports no session.
 */
export function hasCurrentSession(sessions: SessionListLike | null | undefined): boolean {
  const byId = sessions?.byId
  if (!byId) return false
  for (const summary of Object.values(byId)) {
    if ((summary?.retainedBy?.mainView ?? 0) > 0) return true
  }
  return false
}
