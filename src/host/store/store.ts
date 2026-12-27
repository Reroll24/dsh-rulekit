import type {
  CategoryRecord,
  RuleRecord,
  TagRecord,
  TargetRecord,
} from '../../shared/types.ts'

export interface RulekitStore {
  listRules(): RuleRecord[]
  getRule(id: string): RuleRecord | undefined
  putRule(rule: RuleRecord): Promise<void>
  deleteRule(id: string): Promise<void>
  listCategories(): CategoryRecord[]
  getCategory(id: string): CategoryRecord | undefined
  putCategory(record: CategoryRecord): Promise<void>
  deleteCategory(id: string): Promise<void>
  listTags(): TagRecord[]
  getTag(id: string): TagRecord | undefined
  putTag(record: TagRecord): Promise<void>
  deleteTag(id: string): Promise<void>
  listTargets(): TargetRecord[]
  getTarget(id: string): TargetRecord | undefined
  putTarget(record: TargetRecord): Promise<void>
  deleteTarget(id: string): Promise<void>
  close(): Promise<void>
}

export interface KvTableView<V> {
  get(key: string): V | undefined
  entries(): IterableIterator<[string, V]>
  put(key: string, value: V): Promise<void>
  delete(key: string): Promise<boolean>
}

export interface DomainLike {
  table(name: string): KvTableView<unknown>
  close(): Promise<void>
}

/** Production adapter over the official `ctx.storageDomain` handle. */
export class DomainRulekitStore implements RulekitStore {
  private readonly domain: DomainLike

  constructor(domain: DomainLike) {
    this.domain = domain
  }

  private table<V>(name: string): KvTableView<V> {
    return this.domain.table(name) as KvTableView<V>
  }

  private list<V>(name: string): V[] {
    return [...this.table<V>(name).entries()].map(([, value]) => value)
  }

  listRules(): RuleRecord[] {
    return this.list<RuleRecord>('rules')
  }

  getRule(id: string): RuleRecord | undefined {
    return this.table<RuleRecord>('rules').get(id)
  }

  async putRule(rule: RuleRecord): Promise<void> {
    await this.table<RuleRecord>('rules').put(rule.id, rule)
  }

  async deleteRule(id: string): Promise<void> {
    await this.table<RuleRecord>('rules').delete(id)
  }

  listCategories(): CategoryRecord[] {
    return this.list<CategoryRecord>('categories')
  }

  getCategory(id: string): CategoryRecord | undefined {
    return this.table<CategoryRecord>('categories').get(id)
  }

  async putCategory(record: CategoryRecord): Promise<void> {
    await this.table<CategoryRecord>('categories').put(record.id, record)
  }

  async deleteCategory(id: string): Promise<void> {
    await this.table<CategoryRecord>('categories').delete(id)
  }

  listTags(): TagRecord[] {
    return this.list<TagRecord>('tags')
  }

  getTag(id: string): TagRecord | undefined {
    return this.table<TagRecord>('tags').get(id)
  }

  async putTag(record: TagRecord): Promise<void> {
    await this.table<TagRecord>('tags').put(record.id, record)
  }

  async deleteTag(id: string): Promise<void> {
    await this.table<TagRecord>('tags').delete(id)
  }

  listTargets(): TargetRecord[] {
    return this.list<TargetRecord>('targets')
  }

  getTarget(id: string): TargetRecord | undefined {
    return this.table<TargetRecord>('targets').get(id)
  }

  async putTarget(record: TargetRecord): Promise<void> {
    await this.table<TargetRecord>('targets').put(record.id, record)
  }

  async deleteTarget(id: string): Promise<void> {
    await this.table<TargetRecord>('targets').delete(id)
  }

  async close(): Promise<void> {
    await this.domain.close()
  }
}
