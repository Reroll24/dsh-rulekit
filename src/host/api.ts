import type { IncomingMessage, ServerResponse } from 'node:http'
import { DomainError, errorText } from '../shared/errors.ts'
import type {
  ApiFailure,
  ApiSuccess,
  AppState,
  PersistedRuleStatus,
  RuleInput,
  TargetView,
} from '../shared/types.ts'
import type { RulekitEngine } from './core/engine.ts'

// A 100,000-character body can reach roughly 600 KB after JSON escaping
// (control characters become \uXXXX), so leave headroom above the documented maximum.
const MAX_BODY_BYTES = 1024 * 1024

type JsonObject = Record<string, unknown>

class HttpError extends DomainError {}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  if (res.writableEnded || res.destroyed) return
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  res.end(JSON.stringify(payload))
}

function sameOrigin(req: IncomingMessage): boolean {
  const site = req.headers['sec-fetch-site']
  if (typeof site === 'string' && site === 'cross-site') return false
  const origin = req.headers.origin
  if (origin === undefined) return true
  if (typeof origin !== 'string' || origin === '' || origin === 'null') return false
  try {
    const parsed = new URL(origin)
    const host = req.headers.host
    return typeof host !== 'string' || parsed.host === host
  } catch {
    return false
  }
}

async function readJsonBody(req: IncomingMessage): Promise<JsonObject> {
  const chunks: Buffer[] = []
  let total = 0
  for await (const chunk of req) {
    const buffer = typeof chunk === 'string' ? Buffer.from(chunk) : chunk as Buffer
    total += buffer.length
    if (total > MAX_BODY_BYTES) throw new HttpError('BAD_REQUEST', '请求体过大（上限 1 MB）。')
    chunks.push(buffer)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  if (text.trim() === '') return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new HttpError('BAD_REQUEST', '请求体不是有效的 JSON。')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError('BAD_REQUEST', '请求体必须是一个 JSON 对象。')
  }
  return parsed as JsonObject
}

function optionalRevision(body: JsonObject): number | undefined {
  if (body.expectedRevision === undefined) return undefined
  if (typeof body.expectedRevision !== 'number' || !Number.isInteger(body.expectedRevision)) {
    throw new HttpError('BAD_REQUEST', 'expectedRevision 必须是整数。')
  }
  return body.expectedRevision
}

function optionalTargetRevision(body: JsonObject): number | undefined {
  if (body.expectedTargetRevision === undefined) return undefined
  if (typeof body.expectedTargetRevision !== 'number' || !Number.isInteger(body.expectedTargetRevision)) {
    throw new HttpError('BAD_REQUEST', 'expectedTargetRevision 必须是整数。')
  }
  return body.expectedTargetRevision
}

function requireExpectedVersion(body: JsonObject): string | null {
  if (!Object.prototype.hasOwnProperty.call(body, 'expectedVersion')) {
    throw new HttpError('BAD_REQUEST', '缺少 expectedVersion。')
  }
  const value = body.expectedVersion
  if (value !== null && typeof value !== 'string') {
    throw new HttpError('BAD_REQUEST', 'expectedVersion 必须是文本或 null。')
  }
  return value
}

/**
 * `requireAll` is used for updates: every editable field must be present.
 * A field that is present with the wrong type is always rejected instead of
 * being silently dropped (which would blank the body or clear taxonomy).
 */
function asRuleInput(body: JsonObject, requireAll: boolean): Partial<RuleInput> {
  const has = (key: string): boolean => Object.prototype.hasOwnProperty.call(body, key)
  const input: Partial<RuleInput> = {}
  if (has('title') || (requireAll && body.title === undefined)) {
    if (typeof body.title !== 'string') throw new HttpError('VALIDATION', '规则标题必须是文本。')
    input.title = body.title
  }
  if (has('body') || (requireAll && body.body === undefined)) {
    if (typeof body.body !== 'string') throw new HttpError('VALIDATION', '规则正文必须是文本。')
    input.body = body.body
  }
  if (has('categoryId') || (requireAll && body.categoryId === undefined)) {
    if (body.categoryId !== null && typeof body.categoryId !== 'string') {
      throw new HttpError('VALIDATION', '分类 ID 必须是文本或 null。')
    }
    input.categoryId = body.categoryId
  }
  if (has('tagIds') || (requireAll && body.tagIds === undefined)) {
    if (!Array.isArray(body.tagIds)) throw new HttpError('VALIDATION', '标签 ID 列表必须是数组。')
    input.tagIds = body.tagIds as string[]
  }
  return input
}

function decodePart(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    throw new HttpError('BAD_REQUEST', '路径编码无效。')
  }
}

export type RouteMatch =
  | { name: 'state' }
  | { name: 'rule'; id: string }
  | { name: 'rule-status'; id: string }
  | { name: 'rule-delete'; id: string }
  | { name: 'rule-restore'; id: string }
  | { name: 'version-restore'; id: string; versionId: string }
  | { name: 'category-create' }
  | { name: 'category-rename'; id: string }
  | { name: 'category-delete'; id: string }
  | { name: 'tag-create' }
  | { name: 'tag-rename'; id: string }
  | { name: 'tag-delete'; id: string }
  | { name: 'member-add'; targetId: string }
  | { name: 'member-toggle'; targetId: string; ruleId: string }
  | { name: 'member-remove'; targetId: string; ruleId: string }
  | { name: 'member-reorder'; targetId: string }
  | { name: 'target-preview'; targetId: string }
  | { name: 'agents-document'; targetId: string }
  | { name: 'agents-save'; targetId: string }
  | { name: 'agents-parse'; targetId: string }
  | { name: 'agents-copy'; targetId: string }

export function matchRoute(method: string, pathname: string, prefix: string): RouteMatch | null {
  if (!pathname.startsWith(prefix)) return null
  let route = pathname.slice(prefix.length)
  if (route === '' || route === '/') route = '/state'
  if (route.length > 1 && route.endsWith('/')) route = route.slice(0, -1)
  const parts = route.split('/').slice(1).map(decodePart)
  const rest = parts.join('/')
  if (method === 'GET') {
    if (rest === 'state') return { name: 'state' }
    if (parts.length === 2 && parts[0] === 'rules') return { name: 'rule', id: parts[1]! }
    if (parts.length === 3 && parts[0] === 'targets' && parts[2] === 'preview') {
      return { name: 'target-preview', targetId: parts[1]! }
    }
    if (parts.length === 3 && parts[0] === 'targets' && parts[2] === 'agents') {
      return { name: 'agents-document', targetId: parts[1]! }
    }
    return null
  }
  if (method !== 'POST' && method !== 'PUT' && method !== 'PATCH') return null
  if (parts.length === 1 && parts[0] === 'rules' && method === 'POST') return { name: 'rule', id: '' }
  if (parts.length === 2 && parts[0] === 'rules' && method === 'PUT') return { name: 'rule', id: parts[1]! }
  if (parts.length === 3 && parts[0] === 'rules') {
    if (method !== 'POST') return null
    if (parts[2] === 'status') return { name: 'rule-status', id: parts[1]! }
    if (parts[2] === 'delete') return { name: 'rule-delete', id: parts[1]! }
    if (parts[2] === 'restore') return { name: 'rule-restore', id: parts[1]! }
    return null
  }
  if (method === 'POST' && parts.length === 5 && parts[0] === 'rules' && parts[2] === 'versions' && parts[4] === 'restore') {
    return { name: 'version-restore', id: parts[1]!, versionId: parts[3]! }
  }
  if (parts.length === 1 && parts[0] === 'categories' && method === 'POST') return { name: 'category-create' }
  if (method === 'POST' && parts[0] === 'categories') {
    if (parts.length === 2) return { name: 'category-rename', id: parts[1]! }
    if (parts.length === 3 && parts[2] === 'rename') return { name: 'category-rename', id: parts[1]! }
  }
  if (method === 'POST' && parts.length === 3 && parts[0] === 'categories' && parts[2] === 'delete') return { name: 'category-delete', id: parts[1]! }
  if (parts.length === 1 && parts[0] === 'tags' && method === 'POST') return { name: 'tag-create' }
  if (method === 'POST' && parts[0] === 'tags') {
    if (parts.length === 2) return { name: 'tag-rename', id: parts[1]! }
    if (parts.length === 3 && parts[2] === 'rename') return { name: 'tag-rename', id: parts[1]! }
  }
  if (method === 'POST' && parts.length === 3 && parts[0] === 'tags' && parts[2] === 'delete') return { name: 'tag-delete', id: parts[1]! }
  if (parts.length === 3 && parts[0] === 'targets' && parts[2] === 'members' && method === 'POST') {
    return { name: 'member-add', targetId: parts[1]! }
  }
  if (method === 'PUT' && parts.length === 4 && parts[0] === 'targets' && parts[2] === 'members' && parts[3] === 'order') {
    return { name: 'member-reorder', targetId: parts[1]! }
  }
  if (method === 'PATCH' && parts.length === 4 && parts[0] === 'targets' && parts[2] === 'members') {
    return { name: 'member-toggle', targetId: parts[1]!, ruleId: parts[3]! }
  }
  if (method === 'POST' && parts.length === 5 && parts[0] === 'targets' && parts[2] === 'members' && parts[4] === 'remove') {
    return { name: 'member-remove', targetId: parts[1]!, ruleId: parts[3]! }
  }
  if ((method === 'POST' || method === 'PUT') && parts.length === 3 && parts[0] === 'targets' && parts[2] === 'agents') {
    return { name: 'agents-save', targetId: parts[1]! }
  }
  if (method === 'POST' && parts.length === 4 && parts[0] === 'targets' && parts[2] === 'agents' && parts[3] === 'parse') {
    return { name: 'agents-parse', targetId: parts[1]! }
  }
  if (method === 'POST' && parts.length === 4 && parts[0] === 'targets' && parts[2] === 'agents' && parts[3] === 'copy-rules') {
    return { name: 'agents-copy', targetId: parts[1]! }
  }
  return null
}

export interface RulekitApiOptions {
  prefix: string
  engine: RulekitEngine
  listTargets: () => Promise<TargetView[]>
  beforeStateRead?: () => Promise<void>
}

export class RulekitApi {
  private readonly options: RulekitApiOptions

  constructor(options: RulekitApiOptions) {
    this.options = options
  }

  async buildState(): Promise<AppState> {
    const targets = await this.options.listTargets()
    return this.options.engine.buildState(targets)
  }

  private async findTarget(targetId: string): Promise<TargetView> {
    const target = (await this.options.listTargets()).find((item) => item.id === targetId)
    if (!target) throw new HttpError('NOT_FOUND', '目标不存在或当前不可见。')
    return target
  }

  async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      const method = (req.method || 'GET').toUpperCase()
      const parsed = new URL(req.url || '/', 'http://127.0.0.1')
      const route = matchRoute(method, parsed.pathname, this.options.prefix)
      if (route === null) {
        sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: '接口不存在。' } } satisfies ApiFailure)
        return
      }
      if (method === 'GET') {
        await this.handleGet(route, res)
        return
      }
      if (!sameOrigin(req)) {
        sendJson(res, 403, { ok: false, error: { code: 'FORBIDDEN', message: '跨源请求已被拒绝。' } } satisfies ApiFailure)
        return
      }
      const body = await readJsonBody(req)
      await this.handleMutation(route, body, res)
    } catch (error) {
      await this.sendError(res, error)
    }
  }

  private async handleGet(route: RouteMatch, res: ServerResponse): Promise<void> {
    const { engine } = this.options
    if (route.name === 'state') {
      await this.options.beforeStateRead?.()
      sendJson(res, 200, { ok: true, state: await this.buildState() } satisfies ApiSuccess)
      return
    }
    if (route.name === 'rule') {
      if (route.id === '') throw new HttpError('BAD_REQUEST', '缺少规则 id。')
      sendJson(res, 200, { ok: true, detail: engine.ruleDetail(route.id) } satisfies ApiSuccess)
      return
    }
    if (route.name === 'target-preview') {
      const target = await this.findTarget(route.targetId)
      sendJson(res, 200, { ok: true, preview: await engine.preview(target) } satisfies ApiSuccess)
      return
    }
    if (route.name === 'agents-document') {
      const target = await this.findTarget(route.targetId)
      sendJson(res, 200, { ok: true, document: await engine.readAgentsDocument(target) } satisfies ApiSuccess)
      return
    }
    throw new HttpError('NOT_FOUND', '接口不存在。')
  }

  private async handleMutation(route: RouteMatch, body: JsonObject, res: ServerResponse): Promise<void> {
    const { engine } = this.options
    let result
    if (route.name === 'agents-save') {
      if (typeof body.text !== 'string') throw new HttpError('VALIDATION', 'AGENTS.md 内容必须是文本。')
      if (body.confirmBlockChange !== undefined && typeof body.confirmBlockChange !== 'boolean') {
        throw new HttpError('BAD_REQUEST', 'confirmBlockChange 必须是布尔值。')
      }
      const target = await this.findTarget(route.targetId)
      const saved = await engine.saveAgentsDocument(target, {
        text: body.text,
        expectedVersion: requireExpectedVersion(body),
        ...(body.confirmBlockChange === true ? { confirmBlockChange: true } : {}),
      })
      sendJson(res, 200, {
        ok: true,
        message: saved.message,
        write: saved.write,
        document: saved.document,
      } satisfies ApiSuccess)
      return
    }
    if (route.name === 'agents-parse') {
      const target = await this.findTarget(route.targetId)
      const parsed = await engine.parseAgentsDocument(target, requireExpectedVersion(body))
      sendJson(res, 200, { ok: true, document: parsed.document, parse: parsed.parse } satisfies ApiSuccess)
      return
    }
    if (route.name === 'agents-copy') {
      const target = await this.findTarget(route.targetId)
      const copied = await engine.copyAgentsRules(target, requireExpectedVersion(body), body.cards)
      let state: AppState | undefined
      try {
        state = await this.buildState()
      } catch {
        state = undefined
      }
      sendJson(res, 200, {
        ok: true,
        message: copied.message,
        write: copied.write,
        createdCount: copied.createdCount,
        skippedCount: copied.skippedCount,
        skippedTitles: copied.skippedTitles,
        ruleIds: copied.ruleIds,
        ...(state === undefined ? {} : { state }),
      } satisfies ApiSuccess)
      return
    }
    if (route.name === 'rule') {
      if (route.id === '') {
        if (body.status !== undefined && body.status !== 'active' && body.status !== 'disabled' && body.status !== 'archived') {
          throw new HttpError('VALIDATION', '规则状态无效。')
        }
        const status = body.status as PersistedRuleStatus | undefined
        result = await engine.createRule({ ...asRuleInput(body, false), ...(status === undefined ? {} : { status }) })
      } else {
        result = await engine.saveRule(route.id, asRuleInput(body, true), optionalRevision(body))
      }
    } else if (route.name === 'rule-status') {
      const status = typeof body.status === 'string' ? body.status as PersistedRuleStatus : '' as PersistedRuleStatus
      result = await engine.setRuleStatus(route.id, status, optionalRevision(body))
    } else if (route.name === 'rule-delete') {
      result = await engine.deleteRule(route.id, optionalRevision(body))
    } else if (route.name === 'rule-restore') {
      result = await engine.restoreDeletedRule(route.id)
    } else if (route.name === 'version-restore') {
      result = await engine.restoreVersion(route.id, route.versionId)
    } else if (route.name === 'category-create') {
      result = await engine.createCategory(body.name)
    } else if (route.name === 'category-rename') {
      result = await engine.renameCategory(route.id, body.name)
    } else if (route.name === 'category-delete') {
      result = await engine.deleteCategory(route.id)
    } else if (route.name === 'tag-create') {
      result = await engine.createTag(body.name)
    } else if (route.name === 'tag-rename') {
      result = await engine.renameTag(route.id, body.name)
    } else if (route.name === 'tag-delete') {
      result = await engine.deleteTag(route.id)
    } else if (route.name === 'member-add') {
      if (typeof body.ruleId !== 'string' || body.ruleId === '') throw new HttpError('BAD_REQUEST', '缺少 ruleId。')
      if (body.restore !== undefined && typeof body.restore !== 'boolean') throw new HttpError('BAD_REQUEST', 'restore 必须是布尔值。')
      if (body.position !== undefined && (typeof body.position !== 'number' || !Number.isInteger(body.position) || body.position < 0)) {
        throw new HttpError('BAD_REQUEST', 'position 必须是非负整数。')
      }
      const target = await this.findTarget(route.targetId)
      const writeEnabled = typeof body.writeEnabled === 'boolean' ? body.writeEnabled : true
      result = await engine.addMember(target, body.ruleId, optionalTargetRevision(body), writeEnabled, {
        ...(body.restore === true ? { restore: true } : {}),
        ...(body.position === undefined ? {} : { position: body.position as number }),
      })
    } else if (route.name === 'member-toggle') {
      if (typeof body.writeEnabled !== 'boolean') throw new HttpError('BAD_REQUEST', 'writeEnabled 必须是布尔值。')
      result = await engine.toggleMember(route.targetId, route.ruleId, body.writeEnabled, optionalTargetRevision(body))
    } else if (route.name === 'member-remove') {
      result = await engine.removeMember(route.targetId, route.ruleId, optionalTargetRevision(body))
    } else if (route.name === 'member-reorder') {
      result = await engine.reorderMembers(route.targetId, body.ruleIds, optionalTargetRevision(body))
    } else {
      throw new HttpError('NOT_FOUND', '接口不存在。')
    }
    let state: AppState | undefined
    try {
      state = await this.buildState()
    } catch {
      state = undefined
    }
    sendJson(res, 200, {
      ok: true,
      message: result.message,
      write: result.write,
      ...(state === undefined ? {} : { state }),
    } satisfies ApiSuccess)
  }

  private async sendError(res: ServerResponse, error: unknown): Promise<void> {
    const domain = error instanceof DomainError ? error : null
    const status = domain?.status ?? 500
    const code = domain?.code ?? 'INTERNAL'
    const message = domain?.message ?? `操作失败：${errorText(error)}`
    let state: AppState | undefined
    try {
      state = await this.buildState()
    } catch {
      state = undefined
    }
    sendJson(res, status, {
      ok: false,
      error: { code, message, ...(domain?.details ? { details: domain.details } : {}) },
      ...(state === undefined ? {} : { state }),
    } satisfies ApiFailure)
  }
}
