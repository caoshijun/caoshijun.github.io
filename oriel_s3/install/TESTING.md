# Oriel S3 s3v1.25 手动烧录与检查

设备：ESP32-S3，16 MB Flash（QIO 80 MHz），8 MB Octal PSRAM。

## 两种固件

| 文件夹 | 设备 |
|---|---|
| `goouuu_st7796` | Goouuu ESP32-S3 + 3.5 寸 ST7796 SPI 模块（FT6336U 触摸，PCM5102，背面 RGB LED） |
| `jc3248w535c` | Guition JC3248W535C（AXS15231B QSPI 屏与触摸，板载功放，USB-C 直连芯片） |

不要混用：装错固件屏幕会黑屏或花屏（不会损坏硬件），重新烧录正确的固件即可。

## 手动烧录

在对应文件夹执行（替换 PORT；Goouuu 一般是 /dev/cu.wchusbserial…，JC3248W535C 是 /dev/cu.usbmodem…）：

```sh
python -m esptool --chip esp32s3 --port PORT --baud 921600 --before default_reset --after hard_reset \
  write_flash --flash_mode dio --flash_freq 80m --flash_size 16MB \
  0x0 bootloader.bin 0x8000 partition-table.bin 0xe000 ota_data_initial.bin 0x10000 oriel_s3.bin
```

保留设置（NVS：Wi-Fi、显示、触摸校准）时不要 erase_flash。`ota_data_initial.bin` 让设备从第一个程序区启动。

已经运行 Oriel S3（或原 CWBSM3S）的设备，也可以在设备网页「系统 → 设备维护 → 固件升级」只上传 `oriel_s3.bin`。从 s3v1.25 起，设备会拒绝另一块板的固件。

## 检查清单

- 开机串口第一行为 `firmware=s3v1.25`。
- 首次启动的五点触摸校准；之后点按、长按、左右切换应用、上下翻页、顶部下拉快捷面板、底部上推菜单。
- 亮度调节（JC3248W535C 串口有 `BACKLIGHT_PWM pin=1 hz=1220 bits=13`）。
- 喇叭：提示音、闹钟、网络电台。
- SD 卡：音乐、电子书、相册。
- 设备网页显示 Oriel S3；固件升级上传另一块板的固件时被拒绝。
- JC3248W535C：关闭串口监视器（USB 线不拔）后触摸与界面仍然正常。
