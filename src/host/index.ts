import type { IncomingMessage, ServerResponse } from 'node:http'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { API_PREFIX, DEFAULT_BACKUP_KEEP, DEFAULT_RETENTION } from '../shared/constants.ts'
import { errorText } from '../shared/errors.ts'
import type { TargetView } from '../shared/types.ts'
import { RulekitApi } from './api.ts'
import { RulekitEngine, type RulekitEngineOptions } from './core/engine.ts'
import { discoverTargets, type WorkspaceRegistryLike } from './discovery.ts'
import { DomainRulekitStore, type DomainLike } from './store/store.ts'
import { rulekitDomainSpec } from './store/schema.ts'
import { BackupManager, DshWritebackPort, type DshFsLike } from './writeback/port.ts'

export const name = 'dsh-rulekit'
export const inject = ['webServer', 'storageDomain', 'fs']

export interface RulekitConfig {
  dshHome?: string
  backupKeep?: number
  versionKeep?: number
  versionHotHours?: number
  versionMinKeep?: number
  scanMaxDepth?: number
  scanMaxEntries?: number
}

interface HostContextLike {
  webServer: {
    register(route: {
      kind: 'prefix'
      path: string
      auth: 'required'
      handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>
    }): () => void
  }
  storageDomain: { open(spec: unknown): Promise<DomainLike> }
  fs: DshFsLike
  get(name: string): unknown
  effect(callback: () => (() => void | Promise<void>) | void, label?: string): unknown
  logger?: { warn?: (...args: unknown[]) => void; info?: (...args: unknown[]) => void }
}

export function resolveDshHome(config: RulekitConfig = {}): string {
  if (typeof config.dshHome === 'string' && config.dshHome.trim() !== '') return config.dshHome
  if (typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME.trim() !== '') return process.env.DSH_HOME
  return join(homedir(), '.dsh')
}

function sendStartupFailure(res: ServerResponse, message: string): void {
  if (res.writableEnded || res.destroyed) return
  res.statusCode = 500
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify({
    ok: false,
    error: { code: 'STORAGE_FAILED', message: `规则工具箱尚未就绪：${message}` },
  }))
}

function positiveInt(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1 ? Math.trunc(value) : fallback
}

export function apply(ctx: HostContextLike, config: RulekitConfig = {}): void {
  const dshHome = resolveDshHome(config)
  const backupKeep = positiveInt(config.backupKeep, DEFAULT_BACKUP_KEEP)
  const engineOptions: RulekitEngineOptions = {
    backupKeep,
    retention: {
      keep: positiveInt(config.versionKeep, DEFAULT_RETENTION.keep),
      minKeep: positiveInt(config.versionMinKeep, DEFAULT_RETENTION.minKeep),
      hotHours: typeof config.versionHotHours === 'number' && config.versionHotHours >= 0
        ? config.versionHotHours
        : DEFAULT_RETENTION.hotHours,
    },
  }
  let engine: RulekitEngine | null = null
  let disposed = false
  let reconciled = false

  const listTargets = async (): Promise<TargetView[]> => {
    if (engine === null) return []
    let registry: WorkspaceRegistryLike | null = null
    try {
      const candidate = ctx.get('workspaceRegistry')
      if (candidate && typeof (candidate as WorkspaceRegistryLike).list === 'function') {
        registry = candidate as WorkspaceRegistryLike
      }
    } catch {
      registry = null
    }
    return discoverTargets({
      dshHome,
      workspaceRegistry: registry,
      storedTargets: engine.store.listTargets(),
      ...(typeof config.scanMaxDepth === 'number' ? { maxDepth: config.scanMaxDepth } : {}),
      ...(typeof config.scanMaxEntries === 'number' ? { maxEntries: config.scanMaxEntries } : {}),
    })
  }

  const ready: Promise<RulekitApi> = (async () => {
    const domain = await ctx.storageDomain.open(rulekitDomainSpec)
    if (disposed) {
      await domain.close()
      throw new Error('插件已卸载')
    }
    const store = new DomainRulekitStore(domain)
    const backups = new BackupManager(join(dshHome, 'rulekit', 'backups'), backupKeep)
    engine = new RulekitEngine(store, new DshWritebackPort(ctx.fs, backups), engineOptions)
    const currentEngine = engine
    return new RulekitApi({
      prefix: API_PREFIX,
      engine: currentEngine,
      listTargets,
      beforeStateRead: async () => {
        if (reconciled) return
        try {
          const targets = await listTargets()
          const outcome = await currentEngine.reconcile(targets)
          // Keep retrying on later state reads until every recorded target is
          // consistent; failures are also recorded in state.lastWrite.
          if (outcome.issues.length === 0) reconciled = true
        } catch (error) {
          ctx.logger?.warn?.('[dsh-rulekit] startup reconcile failed: %s', errorText(error))
        }
      },
    })
  })()
  // Avoid an unhandled rejection before the first request or disposal observes startup failure.
  void ready.catch(() => {})

  ctx.effect(() => {
    return ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      auth: 'required',
      handler: async (req, res) => {
        try {
          const api = await ready
          await api.handle(req, res)
        } catch (error) {
          sendStartupFailure(res, errorText(error))
        }
      },
    })
  }, 'dsh-rulekit: web api')

  ctx.effect(() => {
    return async () => {
      disposed = true
      try {
        await ready
      } catch {
        // Opening failed or was already cancelled; nothing to close.
      }
      if (engine !== null) {
        const closing = engine
        engine = null
        try {
          await closing.close()
        } catch (error) {
          ctx.logger?.warn?.('[dsh-rulekit] close failed: %s', errorText(error))
        }
      }
    }
  }, 'dsh-rulekit: storage lifecycle')
}
