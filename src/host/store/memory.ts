import type {
  CategoryRecord,
  RuleRecord,
  TagRecord,
  TargetRecord,
} from '../../shared/types.ts'
import type { RulekitStore } from './store.ts'

/** In-memory implementation used by tests and local harnesses; no disk access. */
export class MemoryRulekitStore implements RulekitStore {
  private readonly tables = {
    rules: new Map<string, RuleRecord>(),
    categories: new Map<string, CategoryRecord>(),
    tags: new Map<string, TagRecord>(),
    targets: new Map<string, TargetRecord>(),
  }

  listRules(): RuleRecord[] {
    return [...this.tables.rules.values()].map((value) => structuredClone(value))
  }

  getRule(id: string): RuleRecord | undefined {
    const value = this.tables.rules.get(id)
    return value === undefined ? undefined : structuredClone(value)
  }

  async putRule(rule: RuleRecord): Promise<void> {
    this.tables.rules.set(rule.id, structuredClone(rule))
  }

  async deleteRule(id: string): Promise<void> {
    this.tables.rules.delete(id)
  }

  listCategories(): CategoryRecord[] {
    return [...this.tables.categories.values()].map((value) => structuredClone(value))
  }

  getCategory(id: string): CategoryRecord | undefined {
    const value = this.tables.categories.get(id)
    return value === undefined ? undefined : structuredClone(value)
  }

  async putCategory(record: CategoryRecord): Promise<void> {
    this.tables.categories.set(record.id, structuredClone(record))
  }

  async deleteCategory(id: string): Promise<void> {
    this.tables.categories.delete(id)
  }

  listTags(): TagRecord[] {
    return [...this.tables.tags.values()].map((value) => structuredClone(value))
  }

  getTag(id: string): TagRecord | undefined {
    const value = this.tables.tags.get(id)
    return value === undefined ? undefined : structuredClone(value)
  }

  async putTag(record: TagRecord): Promise<void> {
    this.tables.tags.set(record.id, structuredClone(record))
  }

  async deleteTag(id: string): Promise<void> {
    this.tables.tags.delete(id)
  }

  listTargets(): TargetRecord[] {
    return [...this.tables.targets.values()].map((value) => structuredClone(value))
  }

  getTarget(id: string): TargetRecord | undefined {
    const value = this.tables.targets.get(id)
    return value === undefined ? undefined : structuredClone(value)
  }

  async putTarget(record: TargetRecord): Promise<void> {
    this.tables.targets.set(record.id, structuredClone(record))
  }

  async deleteTarget(id: string): Promise<void> {
    this.tables.targets.delete(id)
  }

  async close(): Promise<void> {}
}
