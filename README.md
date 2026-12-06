# Dark Mode Everywhere

A browser extension for Chromium-based browsers (Brave, Chrome, Edge, Opera, Vivaldi) that turns light websites dark.

## Features

- Automatically darkens websites with a light background; already-dark sites are left untouched.
- Follows the macOS / Windows system theme ("Follow system theme" toggle).
- Images, videos and background pictures keep their original colors.
- Per-site setting: **Auto**, **Always dark**, **Never**.
- Global on/off switch. Settings sync through your browser account.

## Installation

1. Download the repository (`Code → Download ZIP`) and unzip it, or `git clone` it.
2. Open `brave://extensions` (or `chrome://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the project folder.

> In Brave, for "Follow system theme" to work, set the theme to "Same as device" in `brave://settings/appearance`.

## How it works

The page is inverted with the CSS filter `invert(1) hue-rotate(180deg)`, and media elements are inverted back so they keep their original colors.

## License

[MIT](LICENSE)
