# 贡献指南

dsh-rulekit 仍处于早期设计阶段，欢迎通过 Issue 参与需求、场景与设计讨论。核心范围与接口稳定前，请先开 Issue 对齐方向，再提交较大的改动。

## 开发环境

待项目建立代码骨架后补充：DSH 版本要求、包管理器、安装、构建与测试命令。

## GitHub Flow

1. 所有改动都从最新的 `main` 开短期分支：`feat/<slug>`、`fix/<slug>`、`docs/<slug>`、`chore/<slug>`、`refactor/<slug>`、`test/<slug>`。`<slug>` 使用小写英文与连字符。
2. `main` 保持随时可用。不直接向 `main` 推送；包括维护者在内，改动都通过 Pull Request 合入。
3. 一个 PR 只解决一件事，尽量小。描述中写明：改了什么、为什么改、如何验证；涉及界面时附脱敏后的截图。
4. 合并前须通过 CI 并获得维护者审阅，使用 Squash Merge 合并，合并后删除源分支。
5. 尚未完成的实验性工作使用 Draft PR 或单独分支，不把半成品合入 `main`。

## 提交信息

采用 Conventional Commits：`<type>(<scope>): <subject>`。`type` 使用 `feat`、`fix`、`docs`、`test`、`refactor`、`chore` 等；`scope` 可省略；`subject` 可使用中文，说明改动结果。每个提交只做一件事。

## Issue

- 提交前先搜索是否已有相同问题。
- 写清背景、期望结果与实际结果。Bug 请给出复现步骤、DSH 版本与运行环境。
- 不要粘贴 token、cookie、私钥、本机用户名、绝对路径或带个人信息的整屏截图；日志与截图请先脱敏。
- 功能建议请说明使用场景与目标，而不只给实现方案。

## Pull Request

- 标题同样建议采用 Conventional Commits 形式。
- 说明关联 Issue、改动范围、验证方式与已知限制。
- 不提交生成物、个人配置、本机路径、凭据或与本项目无关的内容。
- 审查通过后 Squash Merge；不要在 PR 中混入无关的格式化或重构。
