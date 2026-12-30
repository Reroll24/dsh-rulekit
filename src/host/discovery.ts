import { promises as fsPromises } from 'node:fs'
import { join, resolve } from 'node:path'
import { GLOBAL_TARGET_ID } from '../shared/constants.ts'
import type { TargetRecord, TargetView } from '../shared/types.ts'
import { directoryLabel, keyCase, relativeDisplayPath, targetIdForPath } from './core/paths.ts'

export interface WorkspaceEnvironmentStoreLike {
  mainDirectory(id: string): string
}

export interface WorkspaceLike {
  id: string
  /** DSH 0.3 and earlier stored the workspace's only directory here. Removed in DSH 0.4. */
  path?: string
  title?: string
  /** DSH 0.4+ points at the workspace's default environment instead of storing a directory. */
  defaultEnvironmentId?: string
}

export interface WorkspaceRegistryLike {
  list(): WorkspaceLike[]
  /** DSH 0.4+ environment store. Earlier registries do not expose it. */
  environments?: Partial<WorkspaceEnvironmentStoreLike> | null
}

export interface DiscoveryOptions {
  dshHome: string
  workspaceRegistry?: WorkspaceRegistryLike | null
  storedTargets: readonly TargetRecord[]
  maxDepth?: number
  maxEntries?: number
}

const SKIP_DIRS = new Set(['.git', 'node_modules'])

/**
 * DSH 0.4 removed `Workspace.path`; resolve the workspace's default
 * environment main directory first, and keep the legacy field as a fallback
 * for DSH 0.3.
 */
function workspaceRoot(
  workspace: WorkspaceLike,
  registry: WorkspaceRegistryLike | null | undefined,
): string | null {
  const environmentId = workspace.defaultEnvironmentId
  const environments = registry?.environments
  if (
    typeof environmentId === 'string'
    && environmentId !== ''
    && environments
    && typeof environments.mainDirectory === 'function'
  ) {
    try {
      const directory = environments.mainDirectory(environmentId)
      if (typeof directory === 'string' && directory.trim() !== '') return directory
    } catch {
      // A broken environment must only skip this workspace, not every workspace.
    }
  }
  if (typeof workspace.path === 'string' && workspace.path.trim() !== '') return workspace.path
  return null
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await fsPromises.stat(path)).isDirectory()
  } catch {
    return false
  }
}

function viewFrom(
  descriptor: Omit<TargetView, 'members' | 'revision' | 'updatedAt'>,
  stored: TargetRecord | undefined,
): TargetView {
  return {
    ...descriptor,
    members: stored?.members.map((item) => ({ ...item })) ?? [],
    revision: stored?.revision ?? 0,
    updatedAt: stored?.updatedAt ?? '',
    ...(stored?.originTemplateId === undefined ? {} : { originTemplateId: stored.originTemplateId }),
  }
}

async function scanWorkspace(
  root: string,
  otherRoots: ReadonlySet<string>,
  maxDepth: number,
  maxEntries: number,
): Promise<string[]> {
  const found: string[] = []
  let visited = 0
  let truncated = false

  async function walk(dir: string, depth: number): Promise<void> {
    if (truncated) return
    let entries
    try {
      entries = await fsPromises.readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (truncated) return
      visited += 1
      if (visited > maxEntries) {
        truncated = true
        return
      }
      if (entry.isSymbolicLink()) continue
      const absolute = join(dir, entry.name)
      if (entry.isFile() && entry.name === 'AGENTS.md') {
        found.push(resolve(absolute))
      } else if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name) || depth >= maxDepth) continue
        if (keyCase(resolve(absolute)) !== keyCase(root) && otherRoots.has(keyCase(resolve(absolute)))) continue
        await walk(absolute, depth + 1)
      }
    }
  }

  await walk(root, 0)
  return found
}

/**
 * Merge live DSH workspace discovery with stored target memberships. The live
 * registry owns which targets are visible; stored records own memberships.
 */
export async function discoverTargets(options: DiscoveryOptions): Promise<TargetView[]> {
  const { dshHome, storedTargets } = options
  const storedById = new Map(storedTargets.map((item) => [item.id, item]))
  const maxDepth = options.maxDepth ?? 8
  const maxEntries = options.maxEntries ?? 2000
  const views: TargetView[] = []

  const globalPath = resolve(join(dshHome, 'AGENTS.md'))
  views.push(viewFrom({
    id: GLOBAL_TARGET_ID,
    kind: 'global',
    path: globalPath,
    workspacePath: null,
    workspaceId: null,
    workspaceLabel: '全局',
    relativePath: 'AGENTS.md',
    available: await isDirectory(dshHome),
    ...(await isDirectory(dshHome) ? {} : { unavailableReason: `DSH 数据目录不存在：${dshHome}` }),
  }, storedById.get(GLOBAL_TARGET_ID)))

  let workspaces: WorkspaceLike[] = []
  try {
    const listed = options.workspaceRegistry?.list()
    if (Array.isArray(listed)) workspaces = listed
  } catch {
    workspaces = []
  }
  const seenPaths = new Set<string>()
  const normalized: Array<{ id: string; root: string; label: string }> = []
  for (const workspace of workspaces) {
    if (!workspace) continue
    const directory = workspaceRoot(workspace, options.workspaceRegistry)
    if (directory === null) continue
    const root = resolve(directory)
    const pathKey = keyCase(root)
    if (seenPaths.has(pathKey)) continue
    seenPaths.add(pathKey)
    normalized.push({
      id: typeof workspace.id === 'string' && workspace.id !== '' ? workspace.id : root,
      root,
      label: typeof workspace.title === 'string' && workspace.title.trim() !== '' ? workspace.title.trim() : directoryLabel(root),
    })
  }
  const allRoots = new Set(normalized.map((item) => keyCase(item.root)))

  for (const workspace of normalized) {
    const exists = await isDirectory(workspace.root)
    const rootFile = resolve(join(workspace.root, 'AGENTS.md'))
    const files = new Set<string>([rootFile])
    if (exists) {
      const others = new Set(allRoots)
      others.delete(keyCase(workspace.root))
      for (const file of await scanWorkspace(workspace.root, others, maxDepth, maxEntries)) files.add(file)
    }
    const sorted = [...files].sort((a, b) => {
      if (a === rootFile) return -1
      if (b === rootFile) return 1
      return a.localeCompare(b)
    })
    for (const file of sorted) {
      const id = targetIdForPath(file)
      views.push(viewFrom({
        id,
        kind: 'workspace_file',
        path: file,
        workspacePath: workspace.root,
        workspaceId: workspace.id,
        workspaceLabel: workspace.label,
        relativePath: relativeDisplayPath(workspace.root, file),
        available: exists,
        ...(exists ? {} : { unavailableReason: `工作区目录不存在或不可访问：${workspace.root}` }),
      }, storedById.get(id)))
    }
  }
  return views
}
