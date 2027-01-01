# dsh-rulekit

> 规则工具箱：一个面向 DeepSeek Harness（DSH）的规则管理插件。

把同一条规则只保存一次，按分类和标签整理，按全局或具体工作区自由组合启用。

> **状态：开发试用阶段（`0.1.0-dev.0`），尚未发布到 npm。** 当前在 Windows 上验证了 DSH `0.3.0-rc.5` 与 `0.4.0-rc.2`（0.4 验证 web 后端的插件加载、API 与工作区目标发现）。

## 当前能力

- **共享规则库**：规则只存一份，含标题、Markdown 正文、单个分类、多个标签与状态（启用 / 停用 / 归档 / 已删除）；支持搜索、筛选、排序和未保存修改保护。
- **规则生效工作台**：按全局或具体工作区的 `AGENTS.md` 装配规则；工作区只读继承全局并可追加自己的规则；支持拖拽、排序、写回开关、移除、撤销与写入预览；页头「返回之前会话」可在 DSH 当前有选中会话时一键切回对话。
- **规则库管理页**：三栏工作台，用于编辑规则、管理分类与标签、查看规则被哪些目标使用。
- **单条规则版本历史**：显式保存且有实际变化时留下版本，可查看旧版本正文并恢复；内容一致的历史版本会复用提升，不重复保存快照；删除为软删除，可从「已删除」恢复。
- **可靠写回**：只维护 `AGENTS.md` 中的 `dsh-rulekit` 托管区块，保留区块外原文、CRLF 与 BOM；带写入前备份、原子写入、版本冲突保护、失败回滚与启动对账。
- **输入框快捷入口**：输入框工具带的「规则」按钮打开复用工作台双栏的宽版模态，支持筛选、拖入/排序、写回开关、乐观更新与撤销；右上角「查看 AGENTS.md」可只读预览全局与当前工作区的全部 `AGENTS.md`（默认 Markdown 渲染，可切纯文本）。
- **AGENTS.md 管理与规则拆解**：工具栏「AGENTS.md 管理」默认只读查看、显式编辑全局或当前目标原文（带备份、冲突保护、保留换行与 BOM、托管区块改动确认）；可把原文在本地确定性拆解为规则卡片，并「仅复制到规则库」，不修改原文、不加入目标、不触发写回。
- **中英文界面**：界面词条、操作反馈与错误提示支持中文和 English，跟随 DSH locale 切换。
- **设置页与界面缩放**：工作台新增「设置」标签页；「外观」可按 80%–160%（默认 100%）缩放规则工具箱界面并记住选择，可一键恢复默认（输入框「规则」按钮保持宿主尺寸）。

## 尚未包含

- 模板界面（数据模型预留，后续阶段提供）。
- 其他来源的导入、导出 / 整库备份、显式永久删除。
- AI 辅助拆解（当前仅提供本地确定性拆解）。
- 自定义 `/命令` 与启动时自动导入其他工具的规则。

## 开发与测试

需要 Node.js >= 22 与 pnpm（CI 使用 9.15.1）。支持的 DSH 版本范围见 `package.json` 的 `engines.dsh`。

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
```

`pnpm test` 依次执行类型检查、客户端构建与 Node 内置测试。`lib/` 是构建产物，不提交到 Git；`pnpm install` 通过 `prepare` 自动构建。DSH 运行时需要能加载已构建的 `lib/host/index.js` 与 `lib/client.js`。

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
