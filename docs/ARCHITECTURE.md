# 架构概览

> 状态：2026-12-30 与 `main` 当前实现同步（工作台、输入框快捷模态、`AGENTS.md` 管理与拆解复制、DSH 0.4 兼容）。产品定位与当前能力见仓库 README。

## 定位与边界

- 共享规则库 + 按目标 `AGENTS.md` 装配规则：规则只保存一份，可被全局与多个工作区目标选用。
- 当前已交付规则库工作台、输入框快捷模态、`AGENTS.md` 管理与本地确定性拆解复制，并兼容 DSH 0.3.0-rc.5 / 0.4.0-rc.2；模板界面、其他来源导入导出、AI 辅助拆解与自定义 `/命令` 尚未实现。
- 规则只是写入 `AGENTS.md` 的指令文本；DSH 是否加载、何时加载由原生指令机制决定，本插件不是规则执行器或强制引擎。
- 独立身份：npm 包 `@reroll24/dsh-rulekit`，插件/面板 ID `dsh-rulekit`，HTTP 前缀 `/dsh-rulekit/api`，存储域 `dsh_rulekit`。不沿用上游的数据目录或路由。

## 运行形态

- **Host**：TypeScript 编译为 ESM，在 DSH Host（Node >= 22）内运行；通过 `webServer.register` 注册独立前缀路由并沿用 DSH 鉴权，不另起端口。集成官方 `storageDomain`、`fs` 与 `workspaceRegistry` 服务。
- **Client**：TypeScript + React，由 DSH 提供 React 运行时，不把 React 或第三方 UI 框架打进包；构建为 `window.__ModuleLoader__.load(...)` 懒加载工厂包，注册独立侧栏主面板「规则工具箱」。
- **构建产物**：`lib/` 输出 Host、shared 与 `lib/client.js`，不提交到 Git；`pnpm install` 通过 `prepare` 构建，npm 发布包通过 `files` 包含 `lib/`。

## 数据模型与生效规则

- 存储域 `dsh_rulekit`（版本 1，`per-record` 布局）的表：`rules`、`categories`、`tags`、`targets`、`templates`（预留）。记录为纯 JSON，由 zod schema 校验。
- `RuleRecord`：标题、Markdown 正文、单个分类或 `null`、多个标签、状态（`active` / `disabled` / `archived` / `deleted`）、`revision` 以及该规则自己的 `versions` 数组。状态不是版本快照的一部分，也不回滚成员关系。
- 只有状态为 `active` 且成员 `writeEnabled === true` 的规则会被写出；停用、归档、已删除的规则保留成员关系与写回开关但不写入。
- 规则版本：新建生成第 1 版；有实际变化的显式保存或恢复留下版本。若可编辑内容已与某条历史版本一致，则复用并提升该版本为最新，不保存重复快照；无实际变化不产生版本。删除为软删除，从「已删除」恢复只还原状态与写回，不追加内容版本。默认保留每规则最近 3 版、24 小时内全部保留，超过后收敛为最近 50 版（可配置）；启动对账按内容清理旧记录中的重复版本。
- `TargetRecord`：全局目标 `global` 或具体工作区文件目标；`members` 有序，每项为 `{ ruleId, writeEnabled, addedAt }`。成员排序保存为成员数组顺序；重排接口接受可见成员子集并保持未列出成员的槽位。模板仅预留 `originTemplateId` 与空 `templates` 表位。
- 目标发现：全局为 `$DSH_HOME/AGENTS.md`；工作区来自 `workspaceRegistry`，包含各工作区根目录和目录内有界扫描到的子目录 `AGENTS.md`，跳过 `.git`、`node_modules` 等目录、不跟随符号链接并去重。DSH 0.4 起工作区目录经 `workspaceRegistry.environments.mainDirectory(defaultEnvironmentId)` 解析，DSH 0.3 回退读取旧的 `workspace.path`；单个工作区环境异常只跳过该工作区。目标文件尚不存在也可选择，首次有效写入才创建。
- 生效与继承：全局继承集合是全局目标当前直接材料化的规则；工作区页面只读展示继承并只能追加自己的规则。工作区文件只写自己的直接材料化集合，不把全局规则重复写入；候选区只包含启用且未被当前目标继承或加入的规则。

## 写回协议

- 只维护 `<!-- dsh-rulekit:begin -->` 与 `<!-- dsh-rulekit:end -->` 之间的托管区块；区块外原文、CRLF 与 BOM 保持原样。不存在合法区块时按需追加；规则清空但区块已存在时保留空区块与说明注释。
- 半组、重复或错序的托管标记拒绝写入并在界面与预览中报告，不猜测修复。
- 所有会写回的操作由单一进程内队列串行化：先预检全部受影响目标并计算下一份文本（此时不写文件），再把本次变更持久化到存储域，随后逐个备份并按版本守卫原子写入（已有文件 `replaceIfVersion`，首次创建 `createIfAbsent`）。失败时恢复已写目标并回滚存储记录，再向界面返回失败。
- 启动或打开面板时对账：以存储域为权威，仅修复 `dsh-rulekit` 托管区块；外部内容冲突时保留失败状态并提示。
- 写入前的文件快照位于 `$DSH_HOME/rulekit/backups/<target-key>/`，每个目标默认保留最近 20 份；它们是恢复用备份，不是可浏览的版本历史。

## AGENTS.md 管理与规则拆解

- 工具栏入口「AGENTS.md 管理」可打开全局或当前目标的 `AGENTS.md`；模态默认只读、显式编辑，支持预览/实际文本、未保存保护、保存前备份、版本守卫冲突保护、保留 BOM 与 CRLF/LF、托管区块改动二次确认、缺失文件新建与重载。
- 手动保存只写这一份 `AGENTS.md`，不改规则库内容、目标成员关系或写回状态；保存前检测是否会改动 `dsh-rulekit` 托管区块或标记。
- 本地确定性拆解是纯函数：校验并排除 `dsh-rulekit` 托管区块，损坏标记拒绝拆解；按 Markdown 标题章节拆分，单标题/无标题时回退顶级列表项或独立段落，支持 setext 标题与代码围栏，报告未覆盖片段，标题/正文上限 120 / 100000 字符；不调用模型或网络。
- 「仅复制到规则库」原子批量创建启用规则，按规范化标题与正文跳过已有重复；不加入任何目标、不改写回、不修改原文。AI 辅助拆解与破坏性原文迁移不在当前实现范围。

## Host API 与客户端数据流

- GET 接口提供规范状态（规则摘要、分类/标签、目标与候选/继承、最近写回状态）、规则详情、版本列表与正文、目标写入预览。写入接口覆盖规则新建/保存/改状态/恢复版本/软删除/恢复、分类与标签维护、目标成员添加/切换写回/移除/重排，以及撤销；保存携带 `expectedRevision`，过期返回冲突并附当前版本。
- `AGENTS.md` 管理接口：`GET /targets/:id/agents` 读取原文；`POST /targets/:id/agents` 携带 `expectedVersion` 保存；`POST /targets/:id/agents/parse` 本地确定性拆解候选；`POST /targets/:id/agents/copy-rules` 原子批量复制规则。手动保存不改变目标成员关系或触发规则写回；拆解复制不修改原文。
- 每次变更返回新的规范状态。客户端用共享纯状态转换先做乐观更新，成功以服务端状态替换，失败回滚并提示重试。第一页面操作成功后显示约 8 秒撤销 toast，撤销作为逆操作走同一写回协议，不落长期历史。
- 规则生效页与规则库页保持挂载，各自保留筛选与当前选择；从规则详情可跳转到规则库并选中对应规则。
- 客户端只消费 Host 的规范接口，不直接读写磁盘或 DSH 内部包；显示文字经 locale 服务，中英文各 351 个词条完整覆盖。客户端不含硬编码中文，Host 提示在展示层本地化：中文保留服务端具体提示，英文按错误码与操作类型显示英文提示。

## 源码结构

| 路径 | 职责 |
| --- | --- |
| `src/shared/` | 记录类型、错误与常量、Markdown 解析/工具栏与快捷候选纯函数、乐观状态转换、i18n 词典与提示翻译、API 契约 |
| `src/host/core/` | 规则、版本复用与保留策略、生效/继承/候选、分类标签、成员与目标、`AGENTS.md` 手动读写安全与本地确定性拆解 |
| `src/host/writeback/` | 托管区块渲染与合并、备份轮换、DSH 文件端口与版本守卫 |
| `src/host/store/` | 存储域 schema 与适配、内存实现 |
| `src/host/discovery.ts` | 全局/工作区 `AGENTS.md` 发现与归属 |
| `src/host/api.ts`、`src/host/index.ts` | HTTP 路由校验与 Cordis 插件入口 |
| `src/client/` | React 页面、共享双栏工作台、快捷模态、`AGENTS.md` 管理模态、规则库编辑器、样式、i18n 与 API 客户端 |
| `tests/` | Node 内置测试：核心、规则、版本、托管区块、备份、发现、乐观状态、Markdown、快捷候选、`AGENTS.md` 解析/接口、i18n、API 与文件端口策略 |

## 验证与发布状态

- `pnpm test`：类型检查、客户端构建与 80 项测试；CI 在 Ubuntu + Node 22 上运行相同命令。`main` 仅允许 Squash Merge，要求 `Typecheck, build, and test` 通过，并禁止直接推送。
- 已在 Windows 上验证 DSH `0.3.0-rc.5` 与 `0.4.0-rc.2`（0.4 通过隔离 web 环境验证插件加载、API 与工作区目标发现；0.3 为界面回归基线）；其它平台与 DSH 版本尚未验证。自动化测试以纯核心、内存存储/写回与模拟文件端口为主，尚无浏览器端到端测试。
- 许可文本已落地：上游 MIT 部分见 `LICENSE-MIT`，原创新增部分见 `LICENSE-MITNC-1.0`，归属与改写范围见 `NOTICE`；npm 发布流程与版本号规则尚未完成，项目尚未发布到 npm。
