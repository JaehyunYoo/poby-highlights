// Desktop and web only: a floating "save highlight" button over selected chat text.
// Paseo has no selection API, so this locates the chat through each agent's composer pill:
// the selection must sit in a scroll area that lines up above exactly one registered pill.
import { Platform } from "react-native";
import { COLORS, type HighlightColor, type Palette } from "../shared/highlights";

declare const window: any;
declare const document: any;

export interface ChatAnchor {
  element: any;
  agentId: string;
  agentTitle: string;
  workspaceId: string;
  workspaceName: string;
  colors: { background: string; foreground: string; border: string };
}

const anchors = new Set<ChatAnchor>();
let repaint = () => {};

export function registerAnchor(anchor: ChatAnchor): () => void {
  anchors.add(anchor);
  repaint();
  return () => {
    anchors.delete(anchor);
    repaint();
  };
}

export interface Mark {
  id: string;
  agentId: string;
  text: string;
  color: string;
}


let focus: { id: string; until: number } | null = null;

/** Scrolls to this highlight once its chat is on screen. */
export function requestFocus(id: string): void {
  focus = { id, until: Date.now() + 8000 };
  repaint();
}

function isChatArea(el: any, anchor: ChatAnchor): boolean {
  const overflow = window.getComputedStyle(el).overflowY;
  if ((overflow !== "auto" && overflow !== "scroll") || el.contains(anchor.element)) return false;
  const area = el.getBoundingClientRect();
  const pill = anchor.element.getBoundingClientRect();
  return pill.width > 0 && area.left <= pill.left + 1 && area.right > pill.left && area.top < pill.top;
}

const areas = new WeakMap<ChatAnchor, any>();

function chatAreaOf(anchor: ChatAnchor): any {
  const known = areas.get(anchor);
  if (known?.isConnected && isChatArea(known, anchor)) return known;
  for (let up = anchor.element.parentElement; up && up !== document.body; up = up.parentElement) {
    const found = [...up.querySelectorAll("*")].filter((el: any) => isChatArea(el, anchor));
    if (!found.length) continue;
    found.sort((a: any, b: any) => b.clientHeight - a.clientHeight);
    areas.set(anchor, found[0]);
    return found[0];
  }
  return null;
}

// Whitespace is ignored on both sides: a selection has line breaks the text nodes do not.
function indexText(root: any) {
  const walker = document.createTreeWalker(root, 4 /* text nodes */);
  let text = "";
  const at: [any, number][] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (window.getComputedStyle(node.parentElement).userSelect === "none") continue;
    const value: string = node.nodeValue;
    for (let i = 0; i < value.length; i++) {
      if (/\s/.test(value[i]!)) continue;
      text += value[i];
      at.push([node, i]);
    }
  }
  return { text, at };
}

/** Colors saved text in open chats without touching what Paseo rendered. */
export function installPainter(
  marks: () => readonly Mark[],
  palette: () => Palette,
): { refresh(): void; remove(): void } {
  const nothing = { refresh() {}, remove() {} };
  if (Platform.OS !== "web" || typeof document === "undefined") return nothing;
  const registry = window.CSS?.highlights;
  if (!registry) return nothing;

  const style = document.createElement("style");
  document.head.appendChild(style);

  let timer: any = null;

  const paint = () => {
    timer = null;
    const css = COLORS.map(
      (name) => `::highlight(poby-hl-${name}) { background-color: ${palette()[name]}6b; }`,
    ).join("\n");
    // Writing only on change keeps the observer from repainting forever.
    if (style.textContent !== css) style.textContent = css;
    if (focus && Date.now() > focus.until) focus = null;
    const ranges: Record<string, any[]> = {};
    for (const anchor of anchors) {
      const own = marks().filter((m) => m.agentId === anchor.agentId);
      if (!own.length || !anchor.element.isConnected) continue;
      const area = chatAreaOf(anchor);
      if (!area) continue;
      const { text, at } = indexText(area);
      for (const mark of own) {
        const needle = mark.text.replace(/\s+/g, "");
        const start = needle ? text.indexOf(needle) : -1;
        if (start < 0) continue;
        const range = document.createRange();
        const [first, from] = at[start]!;
        const [last, to] = at[start + needle.length - 1]!;
        range.setStart(first, from);
        range.setEnd(last, to + 1);
        (ranges[mark.color] ??= []).push(range);
        if (focus?.id === mark.id) {
          focus = null;
          const target = first.parentElement;
          const reveal = () => target.scrollIntoView({ block: "center" });
          reveal();
          // Opening a chat can scroll it to the end afterwards.
          setTimeout(reveal, 500);
        }
      }
    }
    for (const name of COLORS) {
      const list = ranges[name];
      if (list) registry.set(`poby-hl-${name}`, new window.Highlight(...list));
      else registry.delete(`poby-hl-${name}`);
    }
  };

  const refresh = () => {
    timer ??= setTimeout(paint, 200);
  };
  repaint = refresh;
  const observer = new window.MutationObserver(refresh);
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  refresh();

  return {
    refresh,
    remove() {
      observer.disconnect();
      clearTimeout(timer);
      repaint = () => {};
      for (const name of COLORS) registry.delete(`poby-hl-${name}`);
      style.remove();
    },
  };
}

function findAnchor(node: any): ChatAnchor | null {
  for (let el = node; el && el !== document.body; el = el.parentElement) {
    const overflow = window.getComputedStyle(el).overflowY;
    if (overflow !== "auto" && overflow !== "scroll") continue;
    const area = el.getBoundingClientRect();
    for (let up = el.parentElement; up; up = up.parentElement) {
      const inside = [...anchors].filter((a) => a.element.isConnected && up.contains(a.element));
      if (inside.length === 0) continue;
      const matches = inside.filter((a) => {
        const pill = a.element.getBoundingClientRect();
        return (
          pill.width > 0 &&
          !el.contains(a.element) &&
          area.left <= pill.left + 1 &&
          area.right > pill.left &&
          area.top < pill.top
        );
      });
      if (matches.length === 1) return matches[0]!;
      break;
    }
  }
  return null;
}

export function installSelectionButton(
  save: (text: string, anchor: ChatAnchor, color: HighlightColor) => Promise<string>,
  palette: () => Palette,
  label: (key: "save" | "saveColor", number?: number) => string,
): () => void {
  if (Platform.OS !== "web" || typeof document === "undefined") return () => {};

  let button: any = null;
  let timer: any = null;

  const hide = () => {
    button?.remove();
    button = null;
  };

  const show = () => {
    hide();
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
    const text = selection.toString().trim();
    if (!text) return;
    const range = selection.getRangeAt(0);
    const common = range.commonAncestorContainer;
    const element = common.nodeType === 1 ? common : common.parentElement;
    if (element?.closest("input, textarea, [contenteditable='true']")) return;
    const anchor = findAnchor(element);
    if (!anchor) return;

    const rect = range.getBoundingClientRect();
    button = document.createElement("div");
    Object.assign(button.style, {
      position: "fixed",
      zIndex: "2147483647",
      top: `${rect.top > 48 ? rect.top - 42 : rect.bottom + 8}px`,
      left: `${Math.max(8, Math.min(rect.left + rect.width / 2 - 80, window.innerWidth - 180))}px`,
      display: "flex",
      alignItems: "center",
      gap: "8px",
      padding: "6px 10px",
      borderRadius: "10px",
      border: `1px solid ${anchor.colors.border}`,
      background: anchor.colors.background,
      color: anchor.colors.foreground,
      font: "600 12px system-ui, sans-serif",
      boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
      userSelect: "none",
    });
    // Keep the text selected while the toolbar is pressed.
    button.addEventListener("mousedown", (event: any) => event.preventDefault());
    button.append(`🖍 ${label("save")}`);
    const target = button;
    COLORS.forEach((color, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", label("saveColor", index + 1));
      Object.assign(dot.style, {
        width: "18px",
        height: "18px",
        padding: "0",
        borderRadius: "9px",
        border: `1px solid ${anchor.colors.border}`,
        background: palette()[color],
        cursor: "pointer",
      });
      dot.addEventListener("click", async () => {
        if (target.dataset.busy) return;
        target.dataset.busy = "1";
        target.textContent = await save(text, anchor, color);
        setTimeout(() => {
          if (button === target) hide();
        }, 1200);
      });
      target.appendChild(dot);
    });
    document.body.appendChild(button);
  };

  const onPointerUp = (event: any) => {
    if (button && button.contains(event.target)) return;
    clearTimeout(timer);
    timer = setTimeout(show, 10);
  };
  const onSelectionChange = () => {
    if (window.getSelection()?.isCollapsed && !button?.dataset.busy) hide();
  };

  document.addEventListener("pointerup", onPointerUp);
  document.addEventListener("keyup", onPointerUp);
  document.addEventListener("selectionchange", onSelectionChange);
  document.addEventListener("scroll", hide, true);

  return () => {
    clearTimeout(timer);
    hide();
    document.removeEventListener("pointerup", onPointerUp);
    document.removeEventListener("keyup", onPointerUp);
    document.removeEventListener("selectionchange", onSelectionChange);
    document.removeEventListener("scroll", hide, true);
  };
}
