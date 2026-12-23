# Pixel Cat · 像素猫桌宠

一只住在 Windows 桌面上的复古像素猫。白猫默认陪伴你工作，右键可以照顾它、换装或打开星空设置小屋。

作者 **无尽的幻象**  
许可证 **MIT**

## 预览

![白色像素猫](assets/white.png)

| 白猫 | 黑猫 | 橘猫 | 紫色星空猫 |
| --- | --- | --- | --- |
| ![白猫](assets/white.png) | ![黑猫](assets/black.png) | ![橘猫](assets/orange.png) | ![星空猫](assets/cosmic.png) |

实际 Electron 窗口截图位于 [docs/screenshots](docs/screenshots)。可用以下命令重新生成。

```powershell
pnpm smoke --screenshots
```

![桌宠窗口](docs/screenshots/desktop-cat.png)

![星空设置界面](docs/screenshots/settings.png)

## 功能

- 透明无边框桌宠，支持置顶、拖动和透明区域鼠标穿透。
- 待机、走路、跑步、睡觉、伸懒腰、进食和开心动画。
- 单击抚摸，双击伸懒腰。右键可喂食、抚摸、睡觉或叫醒、切换皮肤、设置和退出。
- 猫咪会自主走动与休息。设置中可关闭自主行为、减少动画或调整大小。
- 饥饿、心情和体力随时间变化，互动会改变状态。饥饿数值越高表示越饿。
- 系统托盘支持显示、隐藏和退出。双击托盘图标可切换显示状态。
- 根据显示器工作区约束位置，支持负坐标和不同缩放比例。自主走动在当前显示器内进行，拖动可跨屏。
- 位置、皮肤、状态及偏好保存在本机 Electron 用户数据目录，重启后恢复。
- 像素素材由项目代码绘制，可重新生成 PNG 精灵图和 Windows 图标。

## 安装与启动

**[下载 Windows x64 安装程序](https://github.com/cuirenzhe666-sys/pixel-cat-desktop/releases/download/v1.0.0/Pixel-Cat-1.0.0-Setup-x64.exe)**

仓库根目录的同名 EXE 使用 Git LFS 存储。普通源码克隆如需获取该文件，请安装 Git LFS 并执行 `git lfs pull`。

### 使用安装程序

从项目的 GitHub Releases 下载 `Pixel-Cat-版本-Setup-x64.exe`，运行安装向导。安装包面向 Windows x64。未签名的构建可能触发 Windows 信誉提示，请核对下载来源。

### 从源码运行

准备 Windows x64、Node.js 22.13 或更高版本，以及 pnpm 11.25.0。建议使用 Node.js 24。首次安装需要联网下载依赖和 Electron 运行时。请替换下方仓库地址中的用户名。

```powershell
npm install --global pnpm@11.25.0
git clone "https://github.com/你的用户名/pixel-cat-desktop.git"
cd pixel-cat-desktop
pnpm install --frozen-lockfile
pnpm exec install-electron
pnpm start
```

开发时可执行 `pnpm dev`，它会同时打开设置和开发者工具。关闭设置窗口不会退出桌宠，退出请使用右键或托盘菜单。

## 开发与打包

| 命令 | 用途 |
| --- | --- |
| `pnpm start` | 启动桌宠 |
| `pnpm dev` | 以开发入口启动 |
| `pnpm assets` | 从像素绘制代码重新生成素材 |
| `pnpm test` | 运行单元测试 |
| `pnpm check` | 检查脚本语法、页面资源并运行测试 |
| `pnpm smoke` | 启动短时 Electron 窗口，检查渲染与设置通信 |
| `pnpm build:dir` | 生成 Windows 解包目录 |
| `pnpm build:win` | 生成 Windows x64 NSIS 安装程序 |

安装程序输出到 `dist/Pixel-Cat-版本-Setup-x64.exe`。解包版本位于 `dist/win-unpacked/`。打包需要联网获取构建工具，默认不会上传任何文件。发行前可自行配置代码签名证书。

## 项目结构

```text
src/
  main.cjs             主进程、窗口、托盘、行为与存档
  preload.cjs          隔离的进程通信接口
  shared/model.mjs     状态计算与屏幕边缘处理
  shared/sprite.mjs    原创像素绘制
  renderer/            桌宠和星空设置界面
assets/                PNG 预览、精灵图、托盘图标和 ICO
scripts/               素材生成、检查与 Electron 验证
tests/                 状态与像素绘制测试
docs/screenshots/      界面截图
.github/workflows/     GitHub Actions 检查
```

精灵图每行依次对应待机、走路、跑步、睡觉、伸懒腰、进食和开心，每行包含 8 帧。修改绘制代码后执行 `pnpm assets` 并提交生成的素材。

主进程启用上下文隔离、沙箱和禁用渲染进程的 Node.js 集成。预加载脚本只暴露限定的操作，主进程验证消息来源。页面仅加载本地资源。

## 发布到 GitHub

1. 在 GitHub 创建名为 `pixel-cat-desktop` 的空仓库，按需要选择公开或私有。
2. 在项目目录执行以下命令，将地址替换为自己的仓库地址。

```powershell
git init
git add .
git commit -m "Initial release of Pixel Cat"
git branch -M main
git remote add origin "https://github.com/你的用户名/pixel-cat-desktop.git"
git push -u origin main
```

3. 推送后查看 Actions 中的项目检查。创建版本标签并推送后，可在 GitHub Releases 中创建对应版本，手动上传安装程序。

```powershell
git tag v1.0.0
git push origin v1.0.0
```

## 许可证

本项目采用 [MIT License](LICENSE)。MIT 允许使用、修改和再分发，保留版权与许可声明即可，适合希望他人自由扩展皮肤和行为的桌宠项目。第三方依赖各自遵循其许可证。
