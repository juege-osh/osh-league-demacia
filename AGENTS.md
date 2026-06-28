# Repository Guidelines

## 项目结构与模块组织
本仓库是基于 npm workspace 的 Electron 桌面应用 monorepo。`apps/desktop` 负责 Electron 主进程、preload bridge 和 `electron-vite` 配置；`apps/renderer` 负责 Vue 3 界面，包括路由、Pinia store、组件和样式。公共代码位于 `packages/shared`、`packages/platform` 和 `packages/lol-core`。测试按包归档在各自的 `tests/` 目录下，例如 `packages/shared/tests`、`packages/lol-core/tests`。构建产物 `apps/desktop/out` 和 `apps/desktop/dist` 不应作为源码修改目标。

## 构建、测试与开发命令
默认在仓库根目录执行命令。

- `npm install`：安装所有 workspace 依赖。
- `npm run dev`：启动 Electron 桌面开发环境。
- `npm run build`：构建 desktop 主进程、preload 和 renderer。
- `npm run test`：运行当前 Vitest 测试套件。
- `npm run typecheck`：执行 desktop 与 renderer 的 TypeScript 类型检查。
- `npm run lint`：运行 ESLint 校验代码质量。

## 代码风格与命名约定
项目使用 TypeScript 与 Vue SFC，统一 2 空格缩进。遵循 `.prettierrc.json` 中的格式规则：保留分号、使用单引号、保留尾随逗号。Vue 组件文件使用 `PascalCase`，例如 `StatusCard.vue`；函数、变量和 store 字段使用 `camelCase`。新增导入优先使用现有别名，如 `@league-demacia/shared` 和 `@/components/...`。

- 在方法和类中添加注释，以提高代码的可读性和可维护性，特别是在复杂的逻辑或重要的业务逻辑处添加注释，方便后续代码阅读和理解。
- 项目编码统一使用 UTF-8。
- 所有新写入或修改的中文必须使用 UTF-8 正常保存，不得出现乱码、半截字符或错误转码。
- 修改中文内容后，提交前先本地打开文件确认中文显示正常，再继续后续修改。

## 测试规范
测试框架为 Vitest。新增测试应放在对应包的 `tests/*.test.ts` 中，并与被测模块职责保持一致。优先补充小而明确的单元测试，覆盖 service、provider、shared helper 等核心逻辑。提交前至少运行一次 `npm run test`，涉及类型或界面变更时建议同时运行 `npm run typecheck` 与 `npm run lint`。

## 提交与合并请求规范
近期提交采用 Conventional Commits 风格，例如 `feat:`、`fix:`、`chore:`。提交信息使用简洁中文或英文均可，但应保持祈使语气并聚焦单一改动。PR 需包含变更摘要、测试说明、关联 issue；如果修改了 renderer 或 Electron 窗口界面，补充截图或录屏。

## 文档与设计文件要求
仓库内新增或更新的协作文档默认使用中文，避免中英混写。后续设计文件、方案说明、实现计划、评审记录也统一使用中文撰写；如需引用英文术语，先给出中文语义再附英文原词。若新增环境变量、运行方式或架构约束，请同步更新 `README.md` 或相关中文设计文档。

## 安全与配置提示
不要提交密钥、机器本地配置或真实 Riot 客户端凭据。当前 `lol-core` 仍以占位实现为主，如后续接入真实客户端能力，需将敏感配置移出源码，并在文档中明确说明配置方式。
