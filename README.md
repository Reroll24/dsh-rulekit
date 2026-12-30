# dsh-rulekit

> 规则工具箱：一个面向 DeepSeek Harness（DSH）的规则管理插件。

把同一条规则只保存一次，按分类和标签整理，按全局或具体工作区自由组合启用。

> **状态：第一版工作台已实现，处于开发试用阶段（`0.1.0-dev.0`），尚未发布到 npm。** 已在 Windows 上验证 DSH `0.3.0-rc.5` 与 `0.4.0-rc.2`（0.4 验证插件加载、API 与工作区目标发现）。

## 当前能力

- **共享规则库**：每条规则只存一份，包含标题、Markdown 正文、单个分类、多个标签和状态（启用 / 停用 / 归档 / 已删除）；支持搜索、按分类、标签和状态筛选、排序，以及未保存修改保护。
- **规则生效工作台**：选择全局或各工作区的具体 `AGENTS.md`；工作区只读展示全局继承、追加本文件自己的规则；支持拖拽添加与排序、写回开关、移除与约 8 秒撤销，以及写入预览。
- **输入框快捷入口**：输入框工具带的「规则」按钮打开复用工作台双栏的宽版模态，支持分类/标签筛选、从候选添加、移除回候选、拖入与排序、写回开关、乐观更新与约 8 秒撤销；窄屏上下堆叠。
- **AGENTS.md 管理**：工具栏「AGENTS.md 管理」可打开全局或当前目标的原文；默认只读、显式编辑，支持预览/实际文本、未保存保护、保存前备份、版本冲突保护、保留 BOM 与 CRLF/LF、托管区块改动二次确认、缺失文件新建与重载。
- **规则拆解复制**：本地确定性拆解 `AGENTS.md`（排除 `dsh-rulekit` 托管区块），按 Markdown 章节/列表项/段落生成可编辑规则卡片；可设分类与多标签、逐卡纳入或排除、放弃全部；「仅复制到规则库」原子批量创建并跳过重复，不修改原文、不加入目标、不触发写回。
- **规则库管理页**：三栏工作台，用于编辑规则、管理分类与标签、查看每条规则被哪些目标使用。
- **单条规则版本历史**：显式保存且有实际变化时留下版本，可查看旧版本正文并恢复；内容相同的版本会复用并提升为最新，不重复保存快照。删除为软删除，可从「已删除」恢复。
- **可靠写回**：只维护 `AGENTS.md` 中的 `dsh-rulekit` 托管区块，区块外原文、CRLF 与 BOM 保留；写入前备份、原子写入、版本冲突保护、失败回滚与启动对账。
- **乐观交互**：第一页面的成员操作立即更新界面，后台写回失败会回滚并允许重试。
- **中英文界面**：界面词条、操作反馈与错误提示完整支持中文和 English，跟随 DSH locale 切换。

## 尚未包含

- 模板界面——数据模型预留，后续阶段提供。
- 其他来源的导入、导出 / 整库备份与显式永久删除（`AGENTS.md` 的本地拆解复制已支持）。
- AI 辅助拆解——当前仅提供本地确定性拆解，AI 辅助留待后续阶段。
- 自定义 `/命令` 不作为核心功能；不默认在启动时自动导入其他工具的规则。

## 开发与测试

需要 Node.js >= 22 与 pnpm（CI 使用 9.15.1）。`engines.dsh` 同时接受 `^0.3.0-rc.5` 与 `^0.4.0-rc.1`；已在 Windows 上验证 DSH `0.3.0-rc.5` 与 `0.4.0-rc.2`，其它 DSH 版本尚未验证。

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
```

`pnpm test` 依次执行类型检查、客户端构建与 Node 内置测试。`lib/` 是构建产物，不提交到 Git；`pnpm install` 会通过 `prepare` 自动构建。DSH 运行时需要能加载已构建的 `lib/host/index.js` 与 `lib/client.js`。

## 来源与许可

本项目以 [dsh-rules-commands](https://github.com/TomoyoIsPower/dsh-rules-commands) 的 MIT 内核为参考与复用起点，并借鉴 [dsh-agents-editor](https://github.com/wonderandyou/dsh-agents-editor) 的“从输入框即时进入、逐条管理”理念。

许可采用分层方式：

- 来自上游 `dsh-rules-commands` 的 MIT 代码与声明保持 MIT，原文见 [LICENSE-MIT](LICENSE-MIT)；
- 本项目原创的新增代码、文档与设计采用 [LICENSE-MITNC-1.0](LICENSE-MITNC-1.0)（MIT + NO CLAUDE 冻结版）；
- 上游来源、版本、改写文件与许可文本来源见 [NOTICE](NOTICE)。

因此本项目整体属于 **source-available**，并非 OSI 认可的开源项目。`package.json` 的 `license` 字段按 npm 的自定义许可写法指向 `LICENSE-MITNC-1.0`；包内来自上游的 MIT 部分仍按 MIT 授权。

## 文档

- [文档索引](docs/README.md)
- [贡献指南](docs/CONTRIBUTING.md)
- [架构概览](docs/ARCHITECTURE.md)

## 参与贡献

欢迎通过 Issue 反馈问题，或通过 Discussions 讨论需求、场景与设计想法。提交代码前请先阅读贡献指南；较大的改动请先开 Issue 对齐方向。
