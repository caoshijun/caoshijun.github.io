# Third-party notices

- Retro-Go, ducalex and contributors, GNU General Public License v2.0. Source: https://github.com/ducalex/retro-go . The firmware images on this site are built from upstream commit 4ced120 plus board support for the Goouuu ESP32-S3 + ST7796 and Guition JC3248W535C (AXS15231B display driver, web-serial gamepad input, CJK fallback font, WS2812 status LED). The complete modified source and the patch against upstream are available from the author on request, as the GPL requires. The emulator cores bundled in Retro-Go keep their own upstream licenses; see the Retro-Go repository.
- Fusion Pixel Font 12px, TakWolf, SIL Open Font License 1.1. Source: https://github.com/TakWolf/fusion-pixel-font .
- Firmware built with ESP-IDF v5.3.2, Espressif Systems, Apache License 2.0.
- ESP Web Tools **10.5.2**, ESPHome contributors, Apache License 2.0. Source: https://github.com/esphome/esp-web-tools . Distributed prebuilt browser bundle from the official npm pack (one change: the install dialog writes at the baud rate chosen on the page, 460800 by default, instead of 115200, and its serial transport also remembers DTR = false so the board restarts by itself after flashing, see `vendor/esp-web-tools/version.json`); its LICENSE is in `vendor/esp-web-tools/LICENSE`.

Retro-Go does not include any games. Use only ROMs you own. The installer layout and simple SVG assets were made for this site. No endorsement by the Retro-Go authors, ESPHome, Espressif, Guition, Goouuu or board manufacturers is implied.
