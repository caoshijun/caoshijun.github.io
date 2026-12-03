# Retro-Go 移植版更新记录

## rg1.46-1 · 2026-12-02

- 首个网页烧录版本，基于 Retro-Go 1.46（上游 4ced120），ESP-IDF v5.3.2。
- 新增 Guition JC3248W535C：AXS15231B QSPI 屏幕驱动（PSRAM 整帧 + 后台转置），SD 卡、I2S 音频、电池检测。
- 新增 Goouuu ESP32-S3 + ST7796：单线 SPI 屏幕、共用 SPI 的 SD 卡、PCM5102 音频、WS2812 状态灯。
- 网页手柄：14 键扩展协议，经原生 USB 串口输入；兼容旧的 8 键数据包。
- 内置 Fusion Pixel 12px 点阵字体，中文、日文文件名可正常显示。
