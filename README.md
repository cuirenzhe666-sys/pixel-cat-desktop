<div align="center">

![星伴桌宠 Star Pals](docs/banner.svg)

# 星伴桌宠 · Star Pals

**让桌面住进一支会散步、会交朋友的小队。**

由 Pixel Cat 进化而来。抚摸一只猫，邀请另一位伙伴一起玩，看它们在工作间隙互相打招呼。

[![下载 Windows 版](https://img.shields.io/badge/Windows_x64-下载_4.0-7956b3?style=for-the-badge)](https://github.com/cuirenzhe666-sys/pixel-cat-desktop/releases/download/v4.0.0/Star-Pals-4.0.0-Setup-x64.exe)
[![查看发布版本](https://img.shields.io/badge/GitHub-Releases-302448?style=for-the-badge)](https://github.com/cuirenzhe666-sys/pixel-cat-desktop/releases)

![License MIT](https://img.shields.io/badge/License-MIT-7956b3)
![Platform Windows](https://img.shields.io/badge/Platform-Windows_x64-4466a8)
![Electron](https://img.shields.io/badge/Built_with-Electron-46365c)

</div>

## ✦ 小队里有什么

- **最多 8 位伙伴同屏陪伴**。每位伙伴有独立的位置、形象、饥饿、心情和体力，重启后自动恢复。
- **伙伴会交朋友**。它们会寻找同屏伙伴，挥爪打招呼、玩耍或嗅闻，用文字气泡交流。右键也可以让它主动找朋友。
- **九位原创伙伴**。白猫、黑猫、橘猫、星紫猫、奶油犬、云朵兔、赤狐、林间猫头鹰和薄荷龙采用柔和光影与分层动画。
- **丰富的桌面动作**。散步、小跑、睡觉、伸懒腰、进食、整理毛发、张望等动作可以自主触发，也能从右键菜单选择。
- **安静陪伴**。对白仅显示文字气泡，不播放语音。可在设置中关闭对白。
- **可选宝可梦图鉴**。按名称或编号搜索 1,025 种物种，首次选择时联网获取原画。原画版权说明见下方。
- **为 Windows 桌面设计**。透明无边框、拖动、抚摸、双击、托盘隐藏与显示、置顶、多显示器及缩放支持。

## ✦ 三步开始

1. 从 [4.0 发布页](https://github.com/cuirenzhe666-sys/pixel-cat-desktop/releases/tag/v4.0.0) 下载 `Star-Pals-4.0.0-Setup-x64.exe`。
2. 双击安装并启动「星伴桌宠」。
3. 右键伙伴进入「设置与伙伴管理」，点击「添加同款伙伴」，选中新伙伴后即可换装。右键选择「找伙伴玩」体验互动。

安装包尚未进行代码签名，Windows 可能显示未知发布者提示。请核对下载来源后自行决定是否运行。

## ✦ 看看界面

![伙伴对白与立体风格动画](docs/screenshots/desktop-cat.png)

![深紫色星空设置与伙伴管理](docs/screenshots/settings.png)

## ✦ 从源码运行

需要 Windows x64、Node.js 22.13 或更高版本及 pnpm 11.25.0。

```powershell
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm exec install-electron
pnpm start
```

| 命令 | 用途 |
| --- | --- |
| `pnpm dev` | 启动开发模式 |
| `pnpm assets` | 重新生成原创矢量插画 |
| `pnpm banner` | 重新生成项目横幅 |
| `pnpm icon` | 重新渲染 Windows 图标 |
| `pnpm catalog` / `pnpm types` | 更新图鉴名称和属性数据 |
| `pnpm check` | 语法、资源与单元测试 |
| `pnpm smoke` | 验证 Electron 多窗口、互动和保存 |
| `pnpm smoke --pokemon` | 额外联网验证图鉴原画 |
| `pnpm build:win` | 生成 `dist/Star-Pals-4.0.0-Setup-x64.exe` |

## ✦ 素材与版权

代码和原创矢量素材采用 [MIT 许可证](LICENSE)。原创插画由 `scripts/generate-pets.mjs` 生成。

宝可梦名称和属性数据来自 [PokéAPI](https://github.com/PokeAPI/pokeapi)，可选原画按需从 [PokéAPI sprites](https://github.com/PokeAPI/sprites) 获取并缓存在本机。原画版权归相应权利人所有，不包含在本项目的 MIT 授权内。部分物种可能缺少上游原画。请阅读[第三方声明](THIRD_PARTY_NOTICES.md)及[宝可梦官方版权说明](https://support.pokemon.com/hc/en-us/articles/360000634094-Can-I-use-Pok%C3%A9mon-images-or-materials)，公开使用相关素材前自行确认授权。本项目与权利人无关联。

## ✦ 关于项目

作者 **无尽的幻象**。欢迎提交 Issue 分享体验，或通过 Pull Request 改进原创伙伴与互动功能。
