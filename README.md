# League Demacia

League Demacia 是一个基于 Electron、Vue 3 和 TypeScript 构建的英雄联盟桌面助手。项目通过本机 LCU（League Client Update）接口读取客户端状态、账号信息、排位数据、战绩数据和选人阶段信息，并提供 OP.GG 英雄数据浏览、符文推荐和对局辅助能力。

当前版本主要面向 Windows 桌面环境，适合个人学习、功能验证和英雄联盟客户端工具开发参考。

## 功能概览

### 客户端状态

- 检测英雄联盟客户端连接状态。
- 读取当前登录账号、召唤师等级和游戏阶段。
- 展示当前账号排位概览。
- 展示最近刷新时间和数据来源。

### 生涯信息

- 展示当前账号或指定召唤师的基础资料。
- 展示单双排、灵活排位、云顶之弈等队列数据。
- 展示近期对局列表。
- 支持从其他页面跳转查看指定玩家生涯。

### 战绩查询

- 支持查看当前登录账号历史战绩。
- 支持按 `召唤师名#标签` 查询其他玩家战绩。
- 支持分页加载历史战绩。
- 支持查看对局详情，包括双方玩家、英雄、装备、召唤师技能、符文和基础对局数据。

### 对局信息

- 读取当前游戏阶段。
- 在选人或对局阶段展示玩家信息。
- 展示玩家近期战绩摘要。
- 可从对局玩家跳转查看对应生涯或战绩。

### OP.GG 英雄数据

- 展示英雄梯队列表。
- 支持按模式、大区、段位、位置筛选。
- 支持查看单个英雄详情。
- 展示英雄胜率、登场率、禁用率、排名等统计信息。
- 展示召唤师技能、符文、技能加点、出装路线、核心装备和对抗关系。
- 符文推荐支持展示完整符文树，包括未选中的符文点。
- 支持在选人阶段根据已选英雄自动跳转到对应 OP.GG 英雄详情。

### 符文应用

- 英雄详情页提供“一键应用”按钮。
- 当前版本保留入口和应用流程，实际能力依赖本机 LCU 符文页写入接口是否可用。

### 其他功能

- 自动接受对局功能保留在“其他功能”页面。
- 自动接受交换请求、自动亮起英雄、自动禁用英雄暂时关闭，后续迭代再接入。

## 技术栈

- Electron 35
- electron-vite
- Vue 3
- Vue Router 4
- Pinia
- TypeScript
- Vite
- Vitest
- ESLint
- npm workspaces

## 运行环境

建议环境：

- Windows 10/11
- Node.js 20 或更高版本
- npm 10 或更高版本
- 已安装英雄联盟客户端

说明：

- 真实 LCU 能力需要本机英雄联盟客户端正在运行并登录。
- 未启动客户端时，部分页面只能展示空状态或模拟数据。
- LCU 接口为本机客户端私有接口，可能随客户端版本变化而调整。

## 快速开始

在仓库根目录执行：

```bash
npm install
npm run dev
```

启动后会打开 Electron 桌面应用。

如果需要构建生产版本：

```bash
npm run build
```

如果需要生成 GitHub Release 可上传的 Windows 压缩包：

```bash
npm run dist
```

产物位置：

```text
apps/desktop/release/League-Demacia-0.1.0-win-x64.zip
```

用户下载后解压，运行其中的 `League Demacia.exe` 即可。

## 常用命令

```bash
# 安装依赖
npm install

# 启动桌面开发环境
npm run dev

# 构建 Electron 主进程、preload 和 renderer
npm run build

# 生成可发布的 Windows zip 包
npm run dist

# 仅生成未压缩的 win-unpacked 目录
npm run pack

# TypeScript 类型检查
npm run typecheck

# ESLint 校验
npm run lint

# 运行 Vitest 测试
npm run test
```

## 项目结构

```text
league-demacia/
├─ apps/
│  ├─ desktop/          # Electron 主进程、preload bridge、窗口生命周期和 electron-vite 配置
│  └─ renderer/         # Vue 3 前端界面、路由、Pinia store、组件和样式
├─ packages/
│  ├─ shared/           # 共享 DTO、IPC channel、Result 类型和契约定义
│  ├─ platform/         # 平台能力，如配置、日志、League lockfile 读取
│  └─ lol-core/         # LCU provider、英雄联盟领域逻辑、战绩和 OP.GG 数据处理
├─ docs/                # 项目文档
├─ package.json         # npm workspace 根配置
├─ tsconfig.json        # TypeScript 根配置
└─ README.md
```

## 模块说明

### apps/desktop

负责 Electron 桌面层：

- 创建和管理应用窗口。
- 注册主进程 IPC handler。
- 通过 preload 暴露安全的 `window.leagueDemacia` bridge。
- 管理客户端自动化循环和 LCU 事件订阅。

### apps/renderer

负责用户界面：

- 使用 Vue 3 和 Composition API。
- 使用 Vue Router 管理页面。
- 使用 Pinia 管理客户端状态、账号信息、战绩、OP.GG 数据等状态。
- 主要页面包括客户端、生涯、战绩、对局信息、OP.GG、其他功能。

### packages/shared

负责共享契约：

- IPC channel 常量。
- 前后端共用 DTO。
- `Result<T>` 成功/失败包装类型。
- 客户端状态、战绩、排位、OP.GG、自动化相关类型定义。

### packages/platform

负责平台层能力：

- 应用信息。
- 配置读写抽象。
- 日志接口。
- Windows 下 League lockfile 和客户端进程参数读取。

### packages/lol-core

负责英雄联盟领域能力：

- LCU 客户端 provider。
- mock provider。
- 当前召唤师、排位、战绩、对局阶段读取。
- OP.GG 英雄梯队和英雄详情数据处理。
- 符文应用请求组装。
- LCU WebSocket 事件订阅。

## LCU 连接说明

League Demacia 通过本机 League Client Update 接口读取数据。客户端启动后，应用会尝试从以下来源获取连接信息：

- League lockfile
- League Client UX 日志
- League Client UX 进程命令行参数

连接成功后，应用会通过 HTTPS 请求本地客户端接口，并通过 WebSocket 监听游戏阶段和选人阶段事件。

常见连接问题：

- 英雄联盟客户端未启动。
- 客户端尚未登录完成。
- 当前运行环境不是 Windows。
- 客户端版本更新导致接口返回变化。
- 安全软件阻止本地进程读取或本地 HTTPS 请求。

## OP.GG 自动跳转说明

当前版本已经接入 LCU WebSocket 事件监听。进入英雄选择阶段后，应用会监听选人会话事件：

1. 用户进入英雄选择阶段。
2. 用户选择或锁定英雄。
3. 应用识别当前玩家英雄和分路。
4. 自动切换到 OP.GG 页面。
5. 自动打开对应英雄详情。

该流程比固定轮询更节省资源。若 WebSocket 订阅失败，应用会保留必要的降级刷新逻辑。

## 战绩查询说明

查询其他玩家战绩时，请使用 Riot ID 格式：

```text
召唤师名#标签
```

示例：

```text
Spys#12270
```

如果查询失败，请确认：

- 输入格式是否正确。
- 目标玩家是否可被当前客户端大区查询到。
- 英雄联盟客户端是否已登录。
- 当前客户端接口是否正常返回召唤师搜索结果。

## 开发说明

### 代码风格

- TypeScript + Vue SFC。
- Vue 组件优先使用 `<script setup lang="ts">`。
- 2 空格缩进。
- 单引号。
- 保留分号。
- 中文内容统一使用 UTF-8。

### 分支和提交

建议使用 Conventional Commits：

```text
feat: 添加 OP.GG 英雄详情
fix: 修复战绩分页加载
chore: 调整构建配置
```

### 测试

项目使用 Vitest。提交前建议至少执行：

```bash
npm run typecheck
npm run lint
npm run test
```

注意：如果本地有未完成的实验性测试或开发分支变更，测试结果可能受当前工作区状态影响。

## GitHub 上传建议

上传到 GitHub 前建议检查：

- 不提交 `node_modules/`。
- 不提交 `apps/desktop/dist/`、`apps/desktop/out/` 等构建产物。
- 不提交 `apps/desktop/release/`，发布包应上传到 GitHub Releases。
- 不提交本机 League 客户端凭据、lockfile、日志或真实认证 token。
- 确认 `.gitignore` 已覆盖本地临时文件。
- 至少运行一次 `npm run typecheck` 和 `npm run lint`。

发布 Windows 可运行版本的推荐流程：

1. 本地执行 `npm run dist`。
2. 打开 GitHub 仓库的 Releases 页面。
3. 点击 `Draft a new release`。
4. 创建版本号，例如 `v0.1.0`。
5. 上传 `apps/desktop/release/League-Demacia-0.1.0-win-x64.zip`。
6. 用户下载 zip 后解压，运行 `League Demacia.exe`。

## 当前限制

- 主要针对 Windows 环境。
- LCU 接口依赖本机客户端状态，无法保证所有客户端版本长期兼容。
- OP.GG 数据解析依赖当前数据结构，目标站点结构变化后可能需要适配。
- 自动接受交换请求、自动亮起英雄、自动禁用英雄暂未开放。
- 未提供完整安装包发布流程，当前以源码运行和构建为主。

## 后续计划

- 完善安装包发布流程。
- 增强 OP.GG 数据解析稳定性。
- 完善符文页写入和错误提示。
- 重新设计并接入自动交换、自动亮起、自动禁用功能。
- 增加更多对局详情维度。
- 增加更完整的单元测试和端到端验证。

## 免责声明

本项目为个人学习和工具开发项目，与 Riot Games、腾讯游戏、英雄联盟官方或 OP.GG 官方无从属关系。

使用本项目时请遵守相关游戏服务条款和第三方网站使用规则。项目不会要求或保存 Riot 账号密码，也不应提交任何本机客户端敏感凭据。

## License

本仓库包含 `LICENSE` 文件，请以仓库内许可证内容为准。


## 支持作者

如果这个项目对你有帮助，欢迎请我喝杯咖啡。

### 微信
![微信收款码](./assets/donate/wechat.png)

### 支付宝
![支付宝收款码](./assets/donate/alipay.jpg)
