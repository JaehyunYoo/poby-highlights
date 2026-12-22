import { type PluginSurfaceProps, useRpc, useTranslation } from "@getpaseo/plugin/client";
import { ScrollView, TextInput, useToast } from "@getpaseo/plugin/client/ui";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  COLORS,
  DEFAULT_PALETTE,
  HexSchema,
  type HighlightColor,
  type Palette,
  setPalette,
} from "../shared/highlights";
import { emitChanged } from "./changes";
import { messages } from "./messages";
import { useHighlights } from "./use-highlights";

const PRESETS = ["#F5C84B", "#FF9F45", "#FF6B6B", "#EE7BAE", "#B48CF2", "#5AA9F5", "#3FD0C9", "#4CC38A", "#A3D65C"];

export function ColorSettings({ theme, layout }: PluginSurfaceProps) {
  const { t } = useTranslation(messages);
  const query = useHighlights();
  const save = useRpc(setPalette);
  const toast = useToast();
  const [drafts, setDrafts] = useState<Partial<Record<HighlightColor, string>>>({});
  const palette = query.data?.palette;
  const muted = { color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 };

  const apply = async (next: Palette) => {
    try {
      await save(next);
      setDrafts({});
      emitChanged();
    } catch (error) {
      toast.show(error instanceof Error ? error.message : String(error), { variant: "error" });
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.surface0 }}
      contentContainerStyle={{ padding: layout.compact ? 12 : 20, gap: 14 }}
      keyboardShouldPersistTaps="handled"
    >
      {!palette ? (
        <Text style={muted}>{query.isError ? t("loadFailed", { error: query.error.message }) : t("loading")}</Text>
      ) : (
        <>
          <Text style={muted}>{t("colorsHelp")}</Text>
          {COLORS.map((slot, index) => (
            <View
              key={slot}
              style={{ gap: 8, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface1 }}
            >
              <Text style={{ color: theme.colors.foreground, backgroundColor: `${palette[slot]}6b`, alignSelf: "flex-start" }}>
                {t("preview", { number: index + 1 })}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                {PRESETS.map((hex) => (
                  <Pressable
                    key={hex}
                    accessibilityRole="button"
                    accessibilityLabel={t("changeColor", { number: index + 1, hex })}
                    onPress={() => apply({ ...palette, [slot]: hex })}
                    style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: hex, borderWidth: palette[slot] === hex ? 3 : 0, borderColor: theme.colors.foreground }}
                  />
                ))}
                <TextInput
                  value={drafts[slot] ?? palette[slot]}
                  onChangeText={(value) => setDrafts((current) => ({ ...current, [slot]: value }))}
                  onSubmitEditing={() => {
                    const hex = (drafts[slot] ?? palette[slot]).trim();
                    if (!HexSchema.safeParse(hex).success) {
                      toast.show(t("invalidHex"), { variant: "error" });
                      return;
                    }
                    void apply({ ...palette, [slot]: hex });
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={{ width: 100, color: theme.colors.foreground, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}
                />
              </View>
            </View>
          ))}
          <Pressable accessibilityRole="button" onPress={() => apply(DEFAULT_PALETTE)}>
            <Text style={muted}>{t("resetColors")}</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}
