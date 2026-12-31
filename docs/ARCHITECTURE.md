# 架构概览

> 只记录当前架构边界与关键不变量；交互与 API 细节以源码和测试为准，产品能力见仓库 README。

## 定位与边界

- 共享规则库 + 按目标 `AGENTS.md` 装配规则：规则只保存一份，可被全局与多个工作区目标选用。
- 规则只是写入 `AGENTS.md` 的指令文本；DSH 何时加载由原生指令机制决定，本插件不是规则执行器或强制引擎。
- 独立身份：npm 包 `@reroll24/dsh-rulekit`，插件/面板 ID `dsh-rulekit`，HTTP 前缀 `/dsh-rulekit/api`，存储域 `dsh_rulekit`。

## 运行形态

- **Host**：TypeScript ESM，在 DSH Host 内运行；通过 `webServer.register` 注册鉴权前缀路由并沿用 DSH 鉴权，使用官方 `storageDomain`、`fs` 与 `workspaceRegistry`。
- **Client**：TypeScript + React，由 DSH 提供 React 运行时；构建为模块加载器可加载的工厂包，注册侧栏主面板「规则工具箱」与输入框入口。
- **构建产物**：`lib/` 输出 Host、shared 与 `lib/client.js`，不提交到 Git；安装时 `prepare` 构建，发布包通过 `files` 包含 `lib/`。

## 数据与写回不变量

- 存储域 `dsh_rulekit`（版本 1，`per-record` 布局）包含 `rules`、`categories`、`tags`、`targets`、`templates`（预留）表，记录为纯 JSON，由 zod 校验。
- `RuleRecord` 含标题、Markdown 正文、分类、多个标签、状态（`active` / `disabled` / `archived` / `deleted`）、`revision` 与自己的 `versions`。只有 `active` 且成员 `writeEnabled` 的规则写出；其余状态保留成员关系与开关但不写入。
- 规则版本：新建生成第 1 版；有实际变化的显式保存或恢复留下版本；可编辑内容与历史一致时复用并提升为最新；无实际变化不产生版本。删除为软删除，恢复只还原状态与写回，不追加内容版本。默认保留每规则最近 3 版、24 小时内全部保留，超过后收敛为最近 50 版（可配置）。
- `TargetRecord` 为全局目标 `global` 或具体工作区文件目标；`members` 有序，每项 `{ ruleId, writeEnabled, addedAt }`，顺序即写回顺序。模板只预留 `originTemplateId` 与空 `templates` 表位。
- 目标发现：全局为 `$DSH_HOME/AGENTS.md`；工作区来自 `workspaceRegistry.list()`，主目录优先经 DSH 0.4 的 `environments.mainDirectory(defaultEnvironmentId)` 解析，DSH 0.3 回退 `workspace.path`；单个环境异常只跳过该工作区。扫描工作区根目录与有界子目录的 `AGENTS.md`，跳过 `.git`、`node_modules`、不跟随符号链接并去重。
- 生效与继承：全局继承集合是全局目标当前直接材料化的规则；工作区页面只读展示继承并只能追加自己的规则；工作区文件只写自己的直接材料化集合，不重复写入全局规则。
- 写回只维护 `<!-- dsh-rulekit:begin -->` 与 `<!-- dsh-rulekit:end -->` 之间的托管区块；区块外原文、CRLF/LF 与 BOM 保持原样。标记半组、重复或错序时拒绝写入；规则清空但区块已存在时保留空区块。
- 会写回的操作由单一进程内队列串行化：先预检并计算下一份文本，再持久化存储域，随后逐目标备份并按版本守卫原子写入；失败时恢复已写目标并回滚存储。启动或打开面板时以存储域为权威对账，外部内容冲突时保留失败状态并提示。
- 写入前快照位于 `$DSH_HOME/rulekit/backups/<target-key>/`，每目标默认保留最近 20 份；它们是恢复用备份，不是可浏览的版本历史。

## AGENTS.md 管理与规则拆解

- 工具栏「AGENTS.md 管理」可打开全局或当前目标的原文：默认只读、显式编辑，支持预览/实际文本、未保存保护、保存前备份、版本守卫冲突保护、保留 BOM 与 CRLF/LF、托管区块改动二次确认、缺失文件新建与重载。
- 手动保存只写这一份 `AGENTS.md`，不改规则库内容、目标成员关系或写回状态；保存前检测是否会改动 `dsh-rulekit` 托管区块或标记。
- 本地确定性拆解是纯函数：校验并排除 `dsh-rulekit` 托管区块，损坏标记拒绝拆解；按 Markdown 标题章节拆分，单标题或无标题时回退顶级列表项或独立段落，支持 setext 标题与代码围栏，报告未覆盖片段，标题/正文上限 120 / 100000 字符；不调用模型或网络。
- 「仅复制到规则库」原子批量创建启用规则，按规范化标题与正文跳过已有重复；不加入任何目标、不改写回、不修改原文。AI 辅助拆解与破坏性原文迁移不在当前实现范围。

## Host 与 Client 边界

- 客户端只消费 Host 的规范接口，不直接读写磁盘或 DSH 内部包；用共享纯状态转换先做乐观更新，失败回滚并提示重试，工作台操作成功后提供约 8 秒撤销。
- 规则生效页与规则库页保持挂载，各自保留筛选与当前选择；从规则详情可跳转到规则库并选中对应规则；设置页承载后续设置项（当前为界面缩放）。
- 界面缩放：偏好存客户端 localStorage；主面板根节点与全部 Portal 浮层用 CSS zoom 缩放，主面板与模态内部断点改为容器查询按有效宽度触发，视口单位与浮层定位按缩放换算；输入框「规则」触发按钮不缩放。
- 显示文字经 DSH locale 服务，中英文完整覆盖；不硬编码可见中文，Host 提示在展示层本地化。

## 验证与许可

- 本地与 CI 均运行 `pnpm test`（类型检查、客户端构建与 Node 测试）；CI 在 Ubuntu + Node 22 上运行。自动化测试以纯核心、内存存储/写回与模拟文件端口为主。
- 支持的 DSH 版本范围见 `package.json` 的 `engines.dsh`；Windows 上已验证 `0.3.0-rc.5` 与 `0.4.0-rc.2`（0.4 为隔离 web 环境验证 Host 加载、API 与工作区目标发现），其它平台与版本发布前另行验证。
- 许可：上游 MIT 部分见 `LICENSE-MIT`，原创部分见 `LICENSE-MITNC-1.0`，归属与改写范围见 `NOTICE`；整体为 source-available，非 OSI 开源。
