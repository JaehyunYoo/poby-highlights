# Poby Highlighter

A highlighter for [Paseo](https://paseo.sh) chats. Select the sentences that matter in an agent reply, keep them, and find them again.

![Saved sentences colored in a chat](assets/screenshot.png)

![The Highlighter list](assets/screenshot-list.png)

## Features

- Select text in a chat and save it in one of four colors (desktop and web)
- Saved text stays colored in the chat; opening a highlight's source scrolls to it
- `/hl <text>` and paste-to-add on every platform
- All highlights in one screen, or per agent from the button above the composer
- Notes, search, color filter, quote to composer, Markdown copy
- Four customizable colors (**Settings → Plugins → Poby Highlighter**)
- English and Korean, following the app language (other languages show English)

## Installation

```bash
paseo plugin add github:JaehyunYoo/poby-highlights
```

From a local checkout:

```bash
git clone https://github.com/JaehyunYoo/poby-highlights.git
cd poby-highlights
npm install
npm run typecheck
paseo plugin install "$(pwd)"
```

## Data and limits

Highlights are stored on the daemon machine in `<PASEO_HOME>/poby-highlights/highlights.json`. See [OVERVIEW.md](OVERVIEW.md) for limits.

## License

MIT
