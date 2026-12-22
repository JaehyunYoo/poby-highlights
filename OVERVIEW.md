Save the key sentences of agent replies and read them again.

## How it works

- Desktop and web: select text in a chat and pick one of four colors. The saved text stays colored in that chat.
- Every platform: type `/hl` followed by the text, or paste it into the highlights list.
- Highlighter in the sidebar lists everything. The button above the composer lists the current agent's highlights.
- Each highlight has a note, a color, copy, quote to composer, delete, and a link to its chat. The list can be searched, filtered by color, and copied as Markdown.

## Setup

Requires Paseo 0.22.3 or later. No accounts or tokens. The interface follows the app language: Korean, or English for every other language. The four colors can be changed in the plugin settings.

## Data

Highlights are stored on the daemon machine in `<PASEO_HOME>/poby-highlights/highlights.json`. The plugin sends nothing to outside services. Text you quote into the composer goes to the agent's provider when you send that message.

## Limits

- Paseo has no text selection API. Saving by selection and coloring in chat read the page structure on desktop and web, so a Paseo update can break them.
- Mobile shows the lists but does not color text in chats.
- Only text that Paseo has loaded on screen can be colored or scrolled to. A sentence that appears twice is colored once.
