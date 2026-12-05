# Unslop for YouTube (v0.1)

Hides Shorts, videos you've already watched, and channels you block.

## Install (Chrome, Edge, Brave, Opera)
1. Unzip this folder somewhere you'll keep it.
2. Go to `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the `unslop` folder.
4. Refresh any open YouTube tabs.
5. Pin the extension (puzzle-piece icon) so the popup is one click away.

## Using it
- **Hide Shorts**: removes Shorts shelves, Shorts in search, and the Shorts sidebar link.
- **Hide watched**: hides videos whose red bar is past your threshold, plus anything you've
  had open for 30+ seconds (this catches videos where YouTube removed the red bar).
- **Block a channel**: open one of its videos or its channel page, click the extension,
  then click "Block …". Or type `@handle | Channel Name` lines into the list.

## If something stops working
YouTube renames its page elements every so often. The element names live in
`CARD_SELECTORS` and the helper functions in `content.js`, and in `content.css`.
After editing, click the reload icon on the extension in `chrome://extensions`.
