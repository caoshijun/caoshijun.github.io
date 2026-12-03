# Retro-Go rg1.46-1 手动烧录与检查

设备：ESP32-S3，16 MB Flash，8 MB Octal PSRAM（N16R8）。基于 Retro-Go 1.46（上游 commit 4ced120），ESP-IDF v5.3.2。

## 两种固件

| 文件夹 | 设备 |
|---|---|
| `goouuu_st7796` | Goouuu ESP32-S3 + 3.5 寸 ST7796 SPI 模块（PCM5102 音频，背面 RGB 状态灯） |
| `jc3248w535c` | Guition JC3248W535C（AXS15231B QSPI 屏，板载功放、SD、锂电池，USB-C 直连芯片） |

不要混用：装错固件屏幕会黑屏或花屏（不会损坏硬件），重新烧录正确的固件即可。

## 手动烧录

每个固件是一个合并镜像，从 0x0 写入（替换 PORT；JC3248W535C 和 Goouuu 原生 USB 口是 /dev/cu.usbmodem…，Goouuu COM 口是 /dev/cu.wchusbserial… 或 /dev/cu.usbserial…）：

```sh
python -m esptool --chip esp32s3 --port PORT --baud 921600 write_flash 0x0 retro-go_jc3248w535c.bin
```

也可以用 https://espressif.github.io/esptool-js/ ：Connect → Flash Address 填 `0x0` → 选镜像 → Program。

连不上时：按住 BOOT，按一下 RST，松开 BOOT，再重试。

## Goouuu 接线

| 模块 | 引脚 | GPIO |
|---|---|---|
| 屏幕 | SCK / MOSI / MISO | 18 / 8 / 16 |
| 屏幕 | DC / CS / RST / 背光 | 9 / 11 / 10 / 17 |
| SD 卡 | CS（SCK/MOSI/MISO 与屏幕共用） | 4 |
| PCM5102 | BCK / LRCK / DIN | 38 / 39 / 40（模块 SCK 接地） |
| 板载 | WS2812 RGB 灯 | 48 |

## 屏幕微调

改 `components/retro-go/targets/<板型>/config.h` 后用 `python3 rg_tool.py --target <板型> build-img` 重新编译：

| 现象 | Goouuu（goouuu-st7796） | JC3248W535C（jc3248w535） |
|---|---|---|
| 上下颠倒 | `RG_SCREEN_ROTATION` 1 → 7 | `RG_SCREEN_PANEL_ROTATION` 1 → 3 |
| 左右镜像 | `RG_SCREEN_ROTATION` 改 3 或 5 | — |
| 红蓝反了 | `RG_SCREEN_RGB_BGR` 改 0 | `RG_SCREEN_RGB_BGR` 改 1 |
| 反色 | 初始化序列 `0x21` 改 `0x20` | `RG_SCREEN_INVERT` 改 1 |
| 花屏 | `RG_SCREEN_SPEED` 降到 26 MHz | 保持 40 MHz（80 MHz 不支持） |

## 检查清单

- 开机进入 Retro-Go 启动器，SD 卡（FAT32）上自动建立 `roms`、`retro-go` 目录。
- 网页手柄（`../gamepad/`）连接 `USB JTAG/serial debug unit` 后，方向、A/B、START/SELECT、MENU 均可用；BOOT 键等同 MENU。
- NES、GB、SMS、MD、DOOM 各启动一个游戏，有声音，能存档读档。
- 中文文件名正常显示。
- Goouuu：读写存档时 RGB 灯闪蓝色。JC3248W535C：电池电量显示正常。
