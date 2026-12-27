import { z } from 'zod'

const ruleStatus = z.enum(['active', 'disabled', 'archived', 'deleted'])
const persistedStatus = z.enum(['active', 'disabled', 'archived'])

export const ruleVersionSchema = z.object({
  id: z.string().min(1),
  seq: z.number().int().positive(),
  createdAt: z.string().min(1),
  reason: z.enum(['create', 'save', 'restore']),
  title: z.string(),
  body: z.string(),
  categoryId: z.string().nullable(),
  tagIds: z.array(z.string()),
  restoredFromVersionId: z.string().optional(),
})

export const ruleRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  body: z.string(),
  categoryId: z.string().nullable(),
  tagIds: z.array(z.string()),
  status: ruleStatus,
  statusBeforeDelete: persistedStatus.nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  revision: z.number().int().positive(),
  versions: z.array(ruleVersionSchema),
})

export const categoryRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  order: z.number(),
})

export const tagRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  order: z.number(),
})

export const memberRecordSchema = z.object({
  ruleId: z.string().min(1),
  writeEnabled: z.boolean(),
  addedAt: z.string(),
})

export const targetRecordSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['global', 'workspace_file']),
  path: z.string().min(1),
  workspacePath: z.string().nullable(),
  members: z.array(memberRecordSchema),
  revision: z.number().int().positive(),
  updatedAt: z.string(),
  originTemplateId: z.string().optional(),
})

export const templateRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
})

/**
 * Structural subset of DSH's DomainSpec. Keeping this a plain object lets the
 * storage domain validate records without coupling the core to a runtime import.
 */
export const rulekitDomainSpec = {
  name: 'dsh_rulekit',
  version: 1,
  layout: 'per-record' as const,
  tables: {
    rules: { valueSchema: ruleRecordSchema },
    categories: { valueSchema: categoryRecordSchema },
    tags: { valueSchema: tagRecordSchema },
    targets: { valueSchema: targetRecordSchema },
    templates: { valueSchema: templateRecordSchema },
  },
}
