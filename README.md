# 星伴桌宠 · Star Pals

原 Pixel Cat 项目的非像素风格版本。作者为 **无尽的幻象**。

**[下载星伴桌宠 2.0 Windows x64 安装程序](https://github.com/cuirenzhe666-sys/pixel-cat-desktop/releases/download/v2.0.0/Star-Pals-2.0.0-Setup-x64.exe)**

安装包也在仓库根目录以 Git LFS 存储。直接下载建议使用 [Releases](https://github.com/cuirenzhe666-sys/pixel-cat-desktop/releases)，源码 ZIP 中的 LFS 指针无法运行。

## 功能

- 九位原创矢量伙伴，包括白猫、黑猫、橘猫、星紫猫、奶油犬、云朵兔、赤狐、猫头鹰和薄荷龙。
- 透明桌面窗口，支持拖动、抚摸、双击、右键菜单、托盘、置顶和位置恢复。
- 呼吸、走动、跑动、休息、伸展、进食和开心动效。可在设置中减少动画。
- 可按中文、英文或编号搜索 1,025 种宝可梦的物种名称。图鉴包含物种的默认形态，未包含所有地区形态和特殊形态。
- 用户勾选版权提示并选择宝可梦后，应用从 PokéAPI 的公开素材地址按需获取原画，缓存在本机用户数据目录。首次选择需要网络，已缓存的原画可离线使用。部分物种若上游缺少原画会显示加载失败。
- 宝可梦原画为静态插画，桌面动效使用整幅插画的位移、旋转和缩放。

## 截图

![白猫桌宠](docs/screenshots/desktop-cat.png)

![设置与伙伴列表](docs/screenshots/settings.png)

## 运行与打包

需要 Windows x64、Node.js 22.13 或更高版本，以及 pnpm 11.25.0。

```powershell
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm exec install-electron
pnpm start
```

右键桌宠或托盘图标进入设置。在宝可梦图鉴中搜索，勾选原画提示后点击使用所选宝可梦。

| 命令 | 用途 |
| --- | --- |
| `pnpm dev` | 启动设置和开发者工具 |
| `pnpm assets` | 重新生成原创矢量插画 |
| `pnpm icon` | 重新渲染 Windows 图标 |
| `pnpm catalog` | 从 PokéAPI 数据仓库更新物种名称 |
| `pnpm check` | 语法与单元测试 |
| `pnpm smoke` | Electron 窗口和设置通信检查 |
| `pnpm smoke --pokemon` | 额外联网验证宝可梦原画加载 |
| `pnpm build:win` | 生成 `dist/Star-Pals-2.0.0-Setup-x64.exe` |

## 素材与版权

原创矢量插画由 `scripts/generate-pets.mjs` 绘制，代码和原创素材采用 [MIT](LICENSE)。

图鉴名称数据来自 [PokéAPI 数据仓库](https://github.com/PokeAPI/pokeapi)，其许可见 [第三方声明](THIRD_PARTY_NOTICES.md)。按需下载的原画来自 [PokéAPI sprites](https://github.com/PokeAPI/sprites)，版权归相应权利人所有，未包含在本项目的 MIT 授权内。PokéAPI 的代码许可不会授予宝可梦原画使用权。

[宝可梦官方支持页面](https://support.pokemon.com/hc/en-us/articles/360000634094-Can-I-use-Pok%C3%A9mon-images-or-materials) 表示不希望项目使用其知识产权。公开发布含图鉴集成功能的版本前，请自行取得适当授权并评估相关使用条件。本项目与权利人无关联。

## 旧版本

仓库根目录的 `Pixel-Cat-1.0.0-Setup-x64.exe` 是旧版像素桌宠安装程序。新版安装包由 `pnpm build:win` 生成。旧版 Git LFS 文件需要 Git LFS 才能完整获取。
