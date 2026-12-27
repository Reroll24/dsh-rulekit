import { useCallback, useEffect, useState } from 'react'

const zh = {
  'app.title': '规则工具箱',
  'app.rulesTab': '规则生效',
  'app.libraryTab': '规则库',
  'app.loading': '正在装载规则工具箱…',
  'app.loadFailed': '无法载入规则工具箱',
  'app.retry': '重试',
  'app.close': '关闭',
  'app.cancel': '取消',
  'app.confirm': '确认',
  'app.save': '保存',
  'app.add': '添加',
  'app.rename': '重命名',
  'app.delete': '删除',
  'app.working': '处理中…',
  'app.all': '全部',
  'app.untitled': '未命名规则',
  'app.yes': '确定',
  'rules.targetLabel': '目标 AGENTS.md',
  'rules.workspace': '工作目录',
  'rules.file': '具体文件',
  'rules.scopeGlobal': '全局',
  'rules.fileCount': '{count} 个 AGENTS.md',
  'rules.noOtherOptions': '没有其他可选项',
  'rules.preview': '写入预览',
  'rules.ready': '就绪',
  'rules.unavailable': '目标当前不可用',
  'rules.writing': '写回中…',
  'rules.written': '已写回',
  'rules.unchanged': '已更新',
  'rules.failed': '写回失败',
  'rules.retry': '重试',
  'rules.left.title': '预备生效',
  'rules.left.hint': '拖入卡片加入；左栏卡片可拖动排序，也可拖回右侧移除。',
  'rules.left.enabled': '已开启 {enabled}/{total}',
  'rules.inherited': '全局继承',
  'rules.inheritedNote': '由全局统一启用 · 工作区不可关闭',
  'rules.badge.inherited': '全局继承',
  'rules.local': '本文件追加',
  'rules.localNote': '叠加在全局规则之上 · 仅影响此文件',
  'rules.emptyInherited': '全局暂无启用写回的规则。',
  'rules.emptyLocal': '从右侧拖入规则，或点击「添加」。',
  'rules.right.title': '待选择规则',
  'rules.right.hint': '拖入左侧即可加入；点击卡片查看详情。',
  'rules.searchPlaceholder': '搜索标题、简介或标签…',
  'rules.allCategories': '全部分类',
  'rules.allTags': '标签：全部',
  'rules.noCandidates': '没有符合条件的规则',
  'rules.noCandidatesHint': '停用、归档与已删除的规则不会出现在候选区。',
  'rules.dragHandle': '拖动规则',
  'rules.paused': '已暂停 · 不写入',
  'rules.inactive': '规则未启用 · 不写入',
  'rules.active': '生效中',
  'rules.remove': '移除规则',
  'rules.addRule': '添加规则',
  'rules.detail.category': '分类',
  'rules.detail.status': '状态',
  'rules.detail.tags': '标签',
  'rules.detail.usage': '使用情况',
  'rules.detail.noUsage': '尚未加入任何目标。',
  'rules.detail.usedBy': '直接加入 {count} 个目标',
  'rules.detail.inheritedBy': '全局继承到 {count} 个工作区目标',
  'rules.detail.versions': '{count} 个历史版本',
  'rules.detail.edit': '去规则库编辑 →',
  'rules.detail.body': '正文',
  'rules.detail.noBody': '（正文为空）',
  'rules.preview.title': '写入预览',
  'rules.preview.current': '当前文件',
  'rules.preview.proposed': '写入结果',
  'rules.preview.inSync': '磁盘内容与规则库一致',
  'rules.preview.outOfSync': '实际写入后将得到下面的内容',
  'rules.preview.unavailable': '目标当前不可用',
  'rules.preview.loading': '正在读取目标文件…',
  'rules.preview.failed': '无法生成预览',
  'rules.preview.excerptNote': '只读预览完整结果；区块外内容保持原样。',
  'rules.toast.added': '已加入规则「{title}」',
  'rules.toast.removed': '已移除规则「{title}」',
  'rules.toast.toggledOn': '已开启「{title}」的写回',
  'rules.toast.toggledOff': '已暂停「{title}」',
  'rules.toast.reordered': '已调整规则顺序',
  'rules.toast.undo': '撤销',
  'common.undo': '撤销',
  'status.active': '启用',
  'status.disabled': '停用',
  'status.archived': '归档',
  'status.deleted': '已删除',
  'status.activeFilter': '启用中',
  'status.disabledFilter': '已停用',
  'status.archivedFilter': '已归档',
  'status.deletedFilter': '已删除',
  'status.allFilter': '全部',
  'lib.manageTaxonomy': '管理分类与标签',
  'lib.uncategorized': '未分类',
  'lib.searchPlaceholder': '搜索规则标题或简介…',
  'lib.sort.updated': '最近更新',
  'lib.sort.title': '按标题',
  'lib.newRule': '新建规则',
  'lib.rulesCount': '{count} 条规则',
  'lib.emptyList': '没有符合条件的规则',
  'lib.categories': '分类',
  'lib.tags': '标签',
  'lib.editor.editTitle': '编辑规则',
  'lib.editor.createTitle': '新建规则',
  'lib.editor.selectHint': '从中间列表选择一条规则，或新建规则。',
  'lib.editor.titleLabel': '标题',
  'lib.editor.titlePlaceholder': '简短、可辨认的规则名称',
  'lib.editor.categoryLabel': '分类',
  'lib.editor.categoryNone': '未分类',
  'lib.editor.tagsLabel': '标签',
  'lib.editor.noTags': '暂无标签',
  'lib.editor.bodyLabel': 'Markdown 正文',
  'lib.editor.bodyPlaceholder': '写入 AGENTS.md 托管区块的规则正文…',
  'lib.editor.statusLabel': '状态',
  'lib.editor.saveRule': '保存规则',
  'lib.editor.createRule': '创建规则',
  'lib.editor.saving': '保存中…',
  'lib.editor.savedAt': '已保存 {time}',
  'lib.editor.unsaved': '有未保存的修改',
  'lib.editor.clean': '当前内容已保存',
  'lib.editor.loadingRule': '正在读取规则…',
  'lib.editor.versionCount': '{count} 个版本',
  'lib.editor.charCount': '{count} 字符',
  'lib.editor.statusNote': '状态变更立即生效；正文、分类、标签和标题由「保存规则」提交。',
  'lib.editor.lastSaved': '上次保存 {time}',
  'lib.editor.untitledHint': '填写标题和正文后即可创建。',
  'lib.delete': '删除规则',
  'lib.deleteConfirmTitle': '删除规则「{title}」？',
  'lib.deleteConfirmBody': '删除后规则不再写入任何 AGENTS.md，但会保留目标成员关系、写回开关和全部历史版本；可在「已删除」中恢复。',
  'lib.deleteConfirmDirtyBody': '当前规则有尚未保存的修改；删除不会把这些修改存成版本。删除后规则不再写入任何 AGENTS.md，但会保留成员关系、写回开关与已有历史版本；恢复时可以选择保留草稿继续编辑。',
  'lib.deleteConfirmButton': '移到已删除',
  'lib.restoreRule': '从已删除恢复',
  'lib.deletedNotice': '这条规则已删除；成员关系与版本仍保留。恢复后回到删除前状态。',
  'lib.history': '历史版本',
  'lib.historyTitle': '历史版本',
  'lib.historyCount': '{count} 个版本',
  'lib.historyNote': '始终保留最近 {minKeep} 版；{hotHours} 小时内全部保留；超过后每规则保留最近 {keep} 版（热窗内不受此上限清理）。',
  'lib.historyEmpty': '还没有历史版本。',
  'lib.version': '第 {seq} 版',
  'lib.versionReason.create': '创建',
  'lib.versionReason.save': '保存',
  'lib.versionReason.restore': '恢复生成',
  'lib.versionFrom': '恢复自第 {seq} 版',
  'lib.restoreVersion': '恢复到此版本',
  'lib.viewVersion': '查看内容',
  'lib.hideVersion': '收起内容',
  'lib.currentVersion': '当前内容',
  'lib.usageTitle': '出现在哪些目标',
  'lib.usageDirect': '直接加入：{targets}',
  'lib.usageInherited': '全局继承至 {count} 个工作区目标',
  'lib.usageNone': '尚未加入任何目标。',
  'lib.leaveTitle': '放弃未保存的修改？',
  'lib.leaveBody': '当前编辑的内容还没有保存。',
  'lib.leaveConfirm': '放弃修改',
  'lib.leaveCancel': '继续编辑',
  'lib.restoreUnsavedTitle': '用已保存内容覆盖未保存修改？',
  'lib.restoreUnsavedBody': '当前规则有尚未保存的标题、正文、分类或标签修改。继续恢复会用服务器上已保存的内容替换这些修改，未保存的部分将丢失。',
  'lib.restoreUnsavedConfirm': '覆盖并恢复',
  'lib.restoreDeletedUnsavedTitle': '这条规则还有未保存的修改',
  'lib.restoreDeletedUnsavedBody': '可以先恢复规则状态并保留当前草稿，恢复后继续编辑并保存；也可以丢弃草稿，恢复为服务器上已保存的内容。',
  'lib.restoreKeepDraft': '恢复并保留草稿',
  'lib.editor.unsavedShort': '未保存',
  'lib.editor.ruleDeletedReadonly': '已删除规则为只读，恢复后可继续编辑。',
  'taxonomy.title': '管理分类与标签',
  'taxonomy.categories': '分类',
  'taxonomy.tags': '标签',
  'taxonomy.placeholder': '输入名称…',
  'taxonomy.empty': '暂无条目',
  'taxonomy.deleteCategoryConfirm': '删除分类「{name}」？相关规则会归为未分类。',
  'taxonomy.deleteTagConfirm': '删除标签「{name}」？会从相关规则中移除该标签。',
  'taxonomy.nameRequired': '名称不能为空。',
  'toast.undone': '已撤销上一步操作',
  'toast.writeFailed': '写回失败',
  'toast.undoFailed': '撤销失败',
  'error.network': '无法连接规则工具箱服务。',
  'markdown.toolbar': 'Markdown 编辑工具',
  'markdown.rendered': 'Markdown 渲染',
  'markdown.raw': '纯文本',
  'markdown.toggleToRaw': '切换纯文本',
  'markdown.toggleToRendered': '渲染 Markdown',
  'markdown.preview': '预览渲染',
  'markdown.backToEdit': '继续编辑',
  'markdown.previewLabel': '渲染预览',
  'markdown.heading': '二级标题',
  'markdown.bold': '加粗',
  'markdown.italic': '斜体',
  'markdown.strike': '删除线',
  'markdown.quote': '引用',
  'markdown.bulletList': '无序列表',
  'markdown.orderedList': '有序列表',
  'markdown.inlineCode': '行内代码',
  'markdown.codeBlock': '代码块',
  'markdown.link': '插入链接',
  'markdown.hr': '分隔线',
  'markdown.linkShort': '链接',
  'markdown.linkLabel': '链接文字',
  'markdown.boldPlaceholder': '加粗文字',
  'markdown.italicPlaceholder': '斜体文字',
  'markdown.strikePlaceholder': '删除线文字',
  'markdown.codePlaceholder': '代码',
} as const

export type TranslationKey = keyof typeof zh

const en: Partial<Record<TranslationKey, string>> = {
  'app.title': 'Rulekit',
  'app.rulesTab': 'Active Rules',
  'app.libraryTab': 'Library',
  'app.loading': 'Loading Rulekit…',
  'app.loadFailed': 'Could not load Rulekit',
  'app.retry': 'Retry',
  'app.close': 'Close',
  'app.cancel': 'Cancel',
  'app.confirm': 'Confirm',
  'app.save': 'Save',
  'app.add': 'Add',
  'app.rename': 'Rename',
  'app.delete': 'Delete',
  'app.working': 'Working…',
  'app.all': 'All',
  'app.untitled': 'Untitled rule',
  'app.yes': 'OK',
  'rules.targetLabel': 'Target AGENTS.md',
  'rules.workspace': 'Workspace',
  'rules.file': 'File',
  'rules.scopeGlobal': 'Global',
  'rules.fileCount': '{count} AGENTS.md files',
  'rules.preview': 'Write preview',
  'rules.ready': 'Ready',
  'rules.writing': 'Writing…',
  'rules.written': 'Written',
  'rules.failed': 'Write failed',
  'rules.retry': 'Retry',
  'rules.left.title': 'Staged to apply',
  'rules.right.title': 'Available rules',
  'rules.detail.edit': 'Edit in Library →',
  'rules.toast.undo': 'Undo',
  'common.undo': 'Undo',
  'lib.newRule': 'New rule',
  'lib.editor.saveRule': 'Save rule',
  'lib.editor.createRule': 'Create rule',
  'lib.history': 'Version history',
  'lib.historyTitle': 'Version history',
  'lib.delete': 'Delete rule',
  'lib.restoreRule': 'Restore from Deleted',
  'taxonomy.title': 'Manage categories & tags',
}

interface LocaleLike {
  getLocale?: () => { active?: string } | null
  subscribe?: (listener: () => void) => () => void
}

interface LocaleContext {
  get?: (name: string) => unknown
}

function activeLanguage(ctx: LocaleContext | null): 'zh' | 'en' {
  try {
    const service = ctx?.get?.('locale') as LocaleLike | undefined
    const active = service?.getLocale?.()?.active ?? ''
    return active.toLowerCase().startsWith('en') ? 'en' : 'zh'
  } catch {
    return 'zh'
  }
}

export function translate(ctx: LocaleContext | null, key: TranslationKey, params?: Record<string, string | number>): string {
  const lang = activeLanguage(ctx)
  const dict = lang === 'en' ? en : zh
  let text = (dict[key] ?? zh[key]) as string
  if (params) {
    for (const [name, value] of Object.entries(params)) text = text.split(`{${name}}`).join(String(value))
  }
  return text
}

export function useTranslator(ctx: LocaleContext | null): (key: TranslationKey, params?: Record<string, string | number>) => string {
  const [, setRevision] = useState(0)
  useEffect(() => {
    let unsubscribe: undefined | (() => void)
    try {
      const service = ctx?.get?.('locale') as LocaleLike | undefined
      unsubscribe = service?.subscribe?.(() => setRevision((value) => value + 1))
    } catch {
      unsubscribe = undefined
    }
    return () => {
      try {
        unsubscribe?.()
      } catch {
        // The locale service may already be disposed.
      }
    }
  }, [ctx])
  return useCallback((key, params) => translate(ctx, key, params), [ctx])
}
