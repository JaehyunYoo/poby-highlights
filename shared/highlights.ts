import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const COLORS = ["yellow", "green", "blue", "pink"] as const;
export const ColorSchema = z.enum(COLORS);
export type HighlightColor = z.infer<typeof ColorSchema>;

export const HexSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const PaletteSchema = z.object({ yellow: HexSchema, green: HexSchema, blue: HexSchema, pink: HexSchema });
export type Palette = z.infer<typeof PaletteSchema>;
export const DEFAULT_PALETTE: Palette = { yellow: "#F5C84B", green: "#4CC38A", blue: "#5AA9F5", pink: "#EE7BAE" };

export const HighlightSchema = z.object({
  id: z.string(),
  text: z.string(),
  note: z.string(),
  color: ColorSchema,
  agentId: z.string(),
  agentTitle: z.string(),
  workspaceId: z.string(),
  workspaceName: z.string(),
  createdAt: z.string(),
});
export type Highlight = z.infer<typeof HighlightSchema>;

export const NewHighlightSchema = z.object({
  text: z.string().trim().min(1).max(20000),
  agentId: z.string(),
  agentTitle: z.string(),
  workspaceId: z.string(),
  workspaceName: z.string(),
  color: ColorSchema.optional(),
});
export type NewHighlight = z.infer<typeof NewHighlightSchema>;

export const listHighlights = defineRpc({
  name: "highlights.list",
  input: z.object({}),
  output: z.object({ items: z.array(HighlightSchema), palette: PaletteSchema }),
});

export const addHighlight = defineRpc({
  name: "highlights.add",
  input: NewHighlightSchema,
  output: z.object({ item: HighlightSchema, duplicate: z.boolean() }),
});

export const updateHighlight = defineRpc({
  name: "highlights.update",
  input: z.object({ id: z.string(), note: z.string().max(5000).optional(), color: ColorSchema.optional() }),
  output: z.object({ ok: z.boolean() }),
});

export const removeHighlight = defineRpc({
  name: "highlights.remove",
  input: z.object({ id: z.string() }),
  output: z.object({ ok: z.boolean() }),
});

export const setPalette = defineRpc({
  name: "highlights.palette",
  input: PaletteSchema,
  output: z.object({ ok: z.boolean() }),
});
