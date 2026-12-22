import { type PluginSurfaceProps, useRpc } from "@getpaseo/plugin/client";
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
import { useHighlights } from "./use-highlights";

const PRESETS = ["#F5C84B", "#FF9F45", "#FF6B6B", "#EE7BAE", "#B48CF2", "#5AA9F5", "#3FD0C9", "#4CC38A", "#A3D65C"];

export function ColorSettings({ theme, layout }: PluginSurfaceProps) {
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
        <Text style={muted}>{query.isError ? `불러오지 못했습니다: ${query.error.message}` : "불러오는 중…"}</Text>
      ) : (
        <>
          <Text style={muted}>색을 고르거나 #RRGGBB 를 입력하고 Enter 를 누르세요. 저장해 둔 하이라이트에도 바로 적용됩니다.</Text>
          {COLORS.map((slot, index) => (
            <View
              key={slot}
              style={{ gap: 8, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface1 }}
            >
              <Text style={{ color: theme.colors.foreground, backgroundColor: `${palette[slot]}6b`, alignSelf: "flex-start" }}>
                색상 {index + 1} 미리보기 문장
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                {PRESETS.map((hex) => (
                  <Pressable
                    key={hex}
                    accessibilityRole="button"
                    accessibilityLabel={`색상 ${index + 1}을 ${hex}로 변경`}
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
                      toast.show("#RRGGBB 형식으로 입력해 주세요", { variant: "error" });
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
            <Text style={muted}>기본 색으로 되돌리기</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}
