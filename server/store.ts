import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { z } from "zod";
import {
  DEFAULT_PALETTE,
  type Highlight,
  type HighlightColor,
  HighlightSchema,
  type NewHighlight,
  type Palette,
  PaletteSchema,
} from "../shared/highlights";

const FileSchema = z.object({
  items: z.array(HighlightSchema),
  palette: PaletteSchema.default(DEFAULT_PALETTE),
});
type Data = z.infer<typeof FileSchema>;

export function createStore(path: string) {
  let queue: Promise<unknown> = Promise.resolve();

  async function read(): Promise<Data> {
    let raw: string;
    try {
      raw = await readFile(path, "utf8");
    } catch (error) {
      if ((error as { code?: string }).code === "ENOENT") return { items: [], palette: DEFAULT_PALETTE };
      throw error;
    }
    // A damaged file throws here, so a later write never replaces it with an empty list.
    return FileSchema.parse(JSON.parse(raw));
  }

  function mutate<T>(
    change: (items: Highlight[]) => { items: Highlight[]; result: T; palette?: Palette },
  ): Promise<T> {
    const run = queue.then(async () => {
      const data = await read();
      const { items, result, palette = data.palette } = change(data.items);
      await mkdir(dirname(path), { recursive: true });
      const temp = `${path}.tmp`;
      await writeFile(temp, JSON.stringify({ items, palette }, null, 2), "utf8");
      await rename(temp, path);
      return result;
    });
    queue = run.catch(() => {});
    return run;
  }

  return {
    async list() {
      await queue;
      return read();
    },
    add(input: NewHighlight) {
      return mutate((items) => {
        const existing = items.find((i) => i.agentId === input.agentId && i.text === input.text);
        if (existing) {
          // Saving again with another color recolors the saved one.
          const item = { ...existing, color: input.color ?? existing.color };
          return {
            items: items.map((i) => (i.id === item.id ? item : i)),
            result: { item, duplicate: true },
          };
        }
        const item: Highlight = {
          ...input,
          id: randomUUID(),
          note: "",
          color: input.color ?? "yellow",
          createdAt: new Date().toISOString(),
        };
        return { items: [item, ...items], result: { item, duplicate: false } };
      });
    },
    update({ id, note, color }: { id: string; note?: string; color?: HighlightColor }) {
      return mutate((items) => ({
        items: items.map((i) =>
          i.id === id ? { ...i, note: note ?? i.note, color: color ?? i.color } : i,
        ),
        result: { ok: items.some((i) => i.id === id) },
      }));
    },
    setPalette(palette: Palette) {
      return mutate((items) => ({ items, palette, result: { ok: true } }));
    },
    remove({ id }: { id: string }) {
      return mutate((items) => ({
        items: items.filter((i) => i.id !== id),
        result: { ok: items.some((i) => i.id === id) },
      }));
    },
  };
}
