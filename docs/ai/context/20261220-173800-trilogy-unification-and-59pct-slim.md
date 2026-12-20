# 锈湖三部曲架构统一与 59.5% 代码瘦身归档（天堂岛 3D）

- **时间**: 2026-12-20 17:38 (JST)
- **三部曲整体指标**: 总物理源码从 **121,555 行** 降至 **49,255 行**（净删 **72,300 行，降幅 59.5%**；运行时 JS 从 109,404 行降至 46,705 行，降幅 57.3%；三端发布脚本从 12,151 行降至 2,550 行，降幅 79.0%）。
- **本仓代码量变化**: 54,441 行 -> 21,339 行（独立源码降幅 60.8%）（外加三作共用 `packages/` 5,134 行，经 NTFS 目录联接共享，不重复计入）。

## 核心变更
- 建立基线快照分支 `release/2026-12-13-shipped`（`93507b5`）。
- 接入 `src/shared` -> `../packages`（复用 `core`、`art-kit`、`release`），`dev/minitool` 瘦身为 6 行统一入口脚本；修复 `share.js` 对第十灾标题敏感字脱敏，100% 保留小红书/爱奇艺无 `.rlpm` 包的程序化角色回退建模。
- 历史工作树与散落副本已无损核验归档至 `D:\GameWorkSpace\rusty-lake\_archive_legacy_clones\`。

## 自动化验证与三端产物校验
- 单元测试（`node --test`）与 `esbuild` ES2017/Chrome 61 合规闸门全部 0 错误通过，Playwright 实机渲染主菜单与章节卡片 0 报错。
- 最新三端渠道包校验摘要：
  - `rusty-lake-paradise-xhs.zip`: 1.19 MB (`sha256=54bec5644799b6c3...`)
  - `rusty-lake-paradise-233.zip`: 30.71 MB (`sha256=643425ea588138aa...`)
  - `rusty-lake-paradise-iqiyi.zip`: 1.18 MB (`sha256=f2a98951b7e1985b...`)

## 后续待办
- 若后续开放《旅馆 3D》原创章节（苍蝇先生/牛仔先生），可从 `feat/original-chapters` 分支按 `late_common/hub.js` 规范迁入。
- 后续三作新增通用 UI、音效或渠道 SDK 适配，统一在 `D:\GameWorkSpace\rusty-lake\packages\` 单点维护。
