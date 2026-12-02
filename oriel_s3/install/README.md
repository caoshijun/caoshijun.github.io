# Oriel S3 s3v1.25 Web Installer

浏览器烧录页，适用于两块 ESP32-S3 设备：Goouuu ESP32-S3 + 3.5 寸 ST7796 模块，以及 Guition JC3248W535C。

本地测试：在本目录执行 `python3 -m http.server 8766 --bind 127.0.0.1`，用桌面 Chrome 或 Edge 打开 http://127.0.0.1:8766 。不能直接双击 HTML 烧录。

选择设备，等待 4 个文件的 SHA-256 校验通过，再连接 USB 烧录。页面一并写入 bootloader、分区表和 OTA 数据。升级保留设置时不要选择擦除。

本页由源码项目的 `tools/build_s3_site.py` 生成；所有资源随页面提供，不依赖 CDN。手动烧录与检查清单见 TESTING.md。
