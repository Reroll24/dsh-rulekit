export const PACKAGE_NAME = '@reroll24/dsh-rulekit'
export const PLUGIN_ID = 'dsh-rulekit'
export const API_PREFIX = '/dsh-rulekit/api'
export const GLOBAL_TARGET_ID = 'global'

export const BEGIN_MARKER = '<!-- dsh-rulekit:begin -->'
export const END_MARKER = '<!-- dsh-rulekit:end -->'
export const BLOCK_NOTICE = '<!-- 本区块由「规则工具箱」维护；区块外内容保留原样，手工改动区块会在下次写回时被覆盖。 -->'
export const EMPTY_BLOCK_NOTICE = '<!-- 当前没有可写入的规则 -->'

export const RULE_TITLE_MAX = 120
export const RULE_BODY_MAX = 100_000
export const DEFAULT_RETENTION = Object.freeze({
  keep: 50,
  hotHours: 24,
  minKeep: 3,
})
export const DEFAULT_BACKUP_KEEP = 20
