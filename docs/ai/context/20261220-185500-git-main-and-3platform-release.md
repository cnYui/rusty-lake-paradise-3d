# 锈湖天堂岛 3D｜Git 主干合并同步与三平台（233乐园 / 小红书 / 爱奇艺）提审记录（2026-12-20）

## 1. 背景与收尾修复

在完成锈湖三部曲统一架构抽取（`packages/core`、`packages/art-kit`、`packages/release`）与全量代码瘦身（唯一源码由 `121,555` 行缩减至 `49,270` 行，总降幅 **`-59.5%`**；其中《天堂岛 3D》由 `54,441` 行缩减至 `21,346` 行，降幅 **`-60.8%`**）后，完成以下收尾修复并重打全渠道发布包：

1. **程序化音频初始化与环境/配乐切换（`shared/core/audio.js`）**：补齐 `audio.init()` 中 `noiseBuf`（白噪/粉噪/棕噪）生成，修复 `ambience()` 调用 `ambGraph(wantAmb)` 与 `music()` 校验 `PIECES[wantMusic]`。
2. **老内核 WebView 兼容垫片与双指/双击触屏检视（`shared/release/compat.js`、`shared/core/ui.js`）**：补入 `AbortController`、`Element.prototype.replaceChildren` 与 `window.lowMemory` 垫片；移除物品栏槽位 `pointerup` 对合成触屏事件默认 `isPrimary=false` 的误拦截；移除重复赞赏按钮挂载。
3. **GLSL 预处理器换行与全十灾提示表校验**：恢复 `island.js`、`lake.js`、`sky.js`、`props_inner.js`、`props_lake.js`、`props_p3_house.js` 等多行 Shader 模板字符串中 `#include` / `#ifdef` / `#else` / `#endif` 独立行首格式，`dev/common/test_hints.mjs` 全十灾单测 100% 通过。
4. **独立克隆兼容（`dev/minitool/build.py`、`make_iqiyi.py`、`shared/release/build_channel.py`）**：优先解析仓内 `src/shared/release/build_channel.py`，保证本地单物理目录联接与 GitHub 独立克隆均可直接构建。

## 2. Git `main` 提交与远端同步

- **主仓库**：`https://github.com/cnYui/rusty-lake-paradise-3d.git`
- **`main` 提交哈希**：`e3992cc`（`refactor: unify trilogy shared core/art-kit/release and slim paradise codebase (-60.8%)`）
- **历史快照分支远端备份**：`release/2026-12-13-shipped`（`93507b5`）已推送至 `origin`。

## 3. 三平台发版与提审回执（2026-12-20 实查）

| 平台 | 应用名称 | 平台标识 | 提交版本 | 包体文件 / 字节数 | SHA-256 / 远端包地址 | 平台回读状态 |
| --- | --- | --- | --- | --- | --- | --- |
| **小红书** | 锈湖 天堂岛 | `appId: 6ac8538b7e17870015f1bc1f` | **`1.0.32`**（线上 `1.0.31`） | `rusty-lake-paradise-xhs.zip`（`1,251,632` B） | SHA-256: `722b04c89c38e1d76503f6e317f51c9b0482c3c6b1a1686f9d1a81455bfd50fa`<br>pkgFileId: `red_app/DXpqzGsV_jyRvVLhiHmDoUfZKmyp4LiTvg3AyKfWeU_00mU.zip` | **`status=1`（审核中）** |
| **233 乐园** | 锈湖天堂岛3D（玩家自制）【二创】 | `gameCode: 2705189`<br>`code: HqX42LFZDBzsoQ17D7Mn` | **`1.0.14`**（更新重提） | `rusty-lake-paradise-233.zip`（`32,207,853` B） | SHA-256: `ffccea1afa10b8da776d636f5e8dfa191a647a30b09fa9662885e0ac7a694777`<br>OSS: `https://sakura-build-v2.233leyuan.com/developer/ai/resource/717b2caec22e4da7ab4790a498f36a43nlq.zip` | **`status=2`（审核中）** |
| **爱奇艺** | 锈湖天堂岛3D（粉丝自制） | `qipuId: 2373307918094570` | **`v1.10.0`**（线上 `v1.9.0`） | `rusty-lake-paradise-iqiyi.zip`（`1,243,783` B） | SHA-256: `b6ac17f2b6cc63e19ac061cb93b1c3ed89e5905f77988b4dc15fa7c64c9f365c` | **`overallReviewStatus=1`（审核中）** |
