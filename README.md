# Unslop for YouTube

A browser extension that cleans up your YouTube feed:

- **Hides Shorts**: the Shorts rows, Shorts in search, and the sidebar link
- **Hides videos you've already watched**, even when YouTube removes the red bar
- **Hides AI and slop channels** from a shared community blocklist, plus your own blocks

## Install (Chrome, Edge, Brave, Opera)

1. Click the green **Code** button on this page, then **Download ZIP**, and unzip it.
2. Go to `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped `unslop` folder (the one with `manifest.json` in it).
4. Refresh any open YouTube tabs.

## Community blocklist

The list lives in [`blocklist.txt`](blocklist.txt). Every copy of Unslop downloads it twice a day.
You can turn it off in the extension's popup.

**Suggesting a channel:** open one of its videos, click the Unslop icon, then click
**Report as AI/slop**. Or [open a report](../../issues/new?template=report-channel.yml) directly.
Every report is checked by hand before a channel is added.

**Think a channel was added by mistake?** Open an issue and say why.

## Privacy

Unslop doesn't collect anything. Your settings, blocks and watch history stay in your browser.
The only thing it downloads is `blocklist.txt` from this repo.
