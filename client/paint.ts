import type { PluginClientContext } from "@getpaseo/plugin/client";
import { DEFAULT_PALETTE, listHighlights, type Palette } from "../shared/highlights";
import { onChanged } from "./changes";
import { installPainter, type Mark } from "./web";

export function startPainting(client: PluginClientContext): { palette(): Palette; remove(): void } {
  let marks: readonly Mark[] = [];
  let palette = DEFAULT_PALETTE;
  const painter = installPainter(
    () => marks,
    () => palette,
  );
  const load = async () => {
    try {
      ({ items: marks, palette } = await client.rpc(listHighlights, {}));
      painter.refresh();
    } catch (error) {
      console.error("[poby-highlights] load failed", error);
    }
  };
  const stop = onChanged(() => void load());
  void load();
  return {
    palette: () => palette,
    remove() {
      stop();
      painter.remove();
    },
  };
}
