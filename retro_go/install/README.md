# Retro-Go rg1.46-1 Web Installer

浏览器烧录页，适用于两块 ESP32-S3 设备：Goouuu ESP32-S3（N16R8）+ 3.5 寸 ST7796 模块，以及 Guition JC3248W535C。

本地测试：在本目录执行 `python3 -m http.server 8767 --bind 127.0.0.1`，用桌面 Chrome 或 Edge 打开 http://127.0.0.1:8767 。不能直接双击 HTML 烧录。

选择设备，等待合并镜像的大小、芯片类型和 SHA-256 校验通过，再连接 USB 烧录。镜像从 0x0 写入（含 bootloader、分区表和全部模拟器）。

发布新版本：在 retro_go 源码目录执行

```sh
python3 tools/build_web_installer.py --version rgX.Y-N \
  --goouuu retro-go_goouuu-st7796.bin --jc retro-go_jc3248w535_vN.bin \
  --site ../caoshijun.github.io/retro_go/install
```

脚本复制镜像、生成 manifests、release.json / releases.json（保留旧版本）和下载包，然后把 index.html、locales 里的版本号改掉，并在 CHANGELOG.md 记一笔。所有资源随页面提供，不依赖 CDN。手动烧录与检查清单见 TESTING.md。网页手柄在 `../gamepad/`。
