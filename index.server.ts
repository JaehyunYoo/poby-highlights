import { homedir } from "node:os";
import { join } from "node:path";
import type { PluginServerContext } from "@getpaseo/plugin/server";
import { createStore } from "./server/store";
import { addHighlight, listHighlights, removeHighlight, setPalette, updateHighlight } from "./shared/highlights";

export default function contribute(server: PluginServerContext) {
  const home = process.env.PASEO_HOME ?? join(homedir(), ".paseo");
  const store = createStore(join(home, "poby-highlights", "highlights.json"));
  server.handle(listHighlights, () => store.list());
  server.handle(addHighlight, (input) => store.add(input));
  server.handle(updateHighlight, (input) => store.update(input));
  server.handle(removeHighlight, (input) => store.remove(input));
  server.handle(setPalette, (input) => store.setPalette(input));
  return () => {};
}
