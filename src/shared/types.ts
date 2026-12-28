export type RuleStatus = 'active' | 'disabled' | 'archived' | 'deleted'
export type PersistedRuleStatus = Exclude<RuleStatus, 'deleted'>
export type TargetKind = 'global' | 'workspace_file'
export type VersionReason = 'create' | 'save' | 'restore'

export interface RuleVersion {
  id: string
  seq: number
  createdAt: string
  reason: VersionReason
  title: string
  body: string
  categoryId: string | null
  tagIds: string[]
  restoredFromVersionId?: string
}

export interface RuleRecord {
  id: string
  title: string
  body: string
  categoryId: string | null
  tagIds: string[]
  status: RuleStatus
  statusBeforeDelete: PersistedRuleStatus | null
  createdAt: string
  updatedAt: string
  revision: number
  versions: RuleVersion[]
}

export interface CategoryRecord {
  id: string
  name: string
  order: number
}

export interface TagRecord {
  id: string
  name: string
  order: number
}

export interface MemberRecord {
  ruleId: string
  writeEnabled: boolean
  addedAt: string
}

export interface TargetRecord {
  id: string
  kind: TargetKind
  path: string
  workspacePath: string | null
  members: MemberRecord[]
  revision: number
  updatedAt: string
  originTemplateId?: string
}

export interface TemplateRecord {
  id: string
  name: string
  createdAt: string
  updatedAt: string
}

export interface RuleInput {
  title: string
  body: string
  categoryId: string | null
  tagIds: string[]
}

export interface CreateRuleInput extends RuleInput {
  status?: PersistedRuleStatus
}

export interface RuleView extends Omit<RuleRecord, 'versions'> {
  summary: string
  versionCount: number
}

export interface TargetView extends TargetRecord {
  workspaceId: string | null
  workspaceLabel: string
  relativePath: string
  available: boolean
  unavailableReason?: string
}

export interface RetryHint {
  operation: 'add' | 'toggle' | 'remove'
  targetId?: string
  ruleId?: string
  writeEnabled?: boolean
}

export interface WriteFeedback {
  status: 'written' | 'unchanged' | 'failed'
  at: string
  message?: string
  targetIds?: string[]
}

export interface AppState {
  rules: RuleView[]
  categories: CategoryRecord[]
  tags: TagRecord[]
  targets: TargetView[]
  retention: { keep: number; hotHours: number; minKeep: number }
  backupKeep: number
  lastWrite: WriteFeedback | null
  storageReady: boolean
  storageProblem?: string
}

export interface RuleDetail {
  rule: RuleRecord
  usedBy: string[]
  inheritedBy: string[]
}

export interface TargetPreview {
  targetId: string
  path: string
  available: boolean
  exists: boolean
  currentText: string | null
  idealBlock: string
  proposedText: string
  inSync: boolean
  markerError?: string
}

export type AgentsEol = 'lf' | 'crlf'

export interface AgentsDocument {
  targetId: string
  path: string
  exists: boolean
  version: string | null
  /** Editable text: BOM removed, line endings normalized to LF. */
  text: string
  bom: boolean
  eol: AgentsEol
  markerError?: string
}

export interface AgentsCandidate {
  title: string
  body: string
  sourceStart: number
  sourceEnd: number
  lineStart: number
  lineEnd: number
}

export type AgentsUncoveredReason = 'preamble' | 'loose' | 'oversized'

export interface AgentsUncovered {
  text: string
  sourceStart: number
  sourceEnd: number
  lineStart: number
  lineEnd: number
  reason: AgentsUncoveredReason
}

export interface AgentsParseResult {
  candidates: AgentsCandidate[]
  uncovered: AgentsUncovered[]
  managedBlockFound: boolean
  empty: boolean
}

export interface AgentsCopyCard {
  title: string
  body: string
  categoryId: string | null
  tagIds: string[]
}

export interface AgentsCopyOutcome {
  message: string
  write: WriteFeedback
  createdCount: number
  skippedCount: number
  skippedTitles: string[]
  ruleIds: string[]
}

export interface TargetMutationInput {
  targetId: string
  ruleId: string
  expectedTargetRevision?: number
}

export interface ToggleMemberInput extends TargetMutationInput {
  writeEnabled: boolean
}

export interface ApiErrorBody {
  code: string
  message: string
  details?: Record<string, unknown>
}

export interface ApiSuccess {
  ok: true
  state?: AppState
  message?: string
  write?: WriteFeedback
  [key: string]: unknown
}

export interface ApiFailure {
  ok: false
  error: ApiErrorBody
  state?: AppState
}

export type ApiResponse<T extends ApiSuccess = ApiSuccess> = T | ApiFailure
