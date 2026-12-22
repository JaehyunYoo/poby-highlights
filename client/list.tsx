import {
  type PluginAgentPanelProps,
  type PluginComposerPillPopoverProps,
  type PluginHostProps,
  type PluginScreenProps,
  useComposers,
  useRpc,
  useTranslation,
} from "@getpaseo/plugin/client";
import { copyText, Icon, ScrollView, TextInput, useToast } from "@getpaseo/plugin/client/ui";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  addHighlight,
  COLORS,
  type Highlight,
  DEFAULT_PALETTE,
  type HighlightColor,
  removeHighlight,
  updateHighlight,
} from "../shared/highlights";
import { emitChanged } from "./changes";
import { toMarkdown, toQuote } from "./markdown";
import { messages } from "./messages";
import { useHighlights } from "./use-highlights";
import { requestFocus } from "./web";

type Theme = PluginHostProps["theme"];
type OpenAgent = ((agentId: string) => void) | undefined;

function Action({ theme, icon, label, onPress }: { theme: Theme; icon: string; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4, paddingHorizontal: 6 }}
    >
      <Icon name={icon} size={13} color={theme.colors.foregroundMuted} />
      <Text style={{ color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 }}>{label}</Text>
    </Pressable>
  );
}

function Card({ item, theme, openAgent, showSource }: { item: Highlight; theme: Theme; openAgent: OpenAgent; showSource: boolean }) {
  const { t } = useTranslation(messages);
  const update = useRpc(updateHighlight);
  const remove = useRpc(removeHighlight);
  const toast = useToast();
  const composer = useComposers({ agentId: item.agentId })[0];
  const [note, setNote] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const palette = useHighlights().data?.palette ?? DEFAULT_PALETTE;

  const run = async (work: () => Promise<unknown>, done?: string) => {
    try {
      await work();
      emitChanged();
      if (done) toast.show(done);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : String(error), { variant: "error" });
    }
  };

  const quoteToAgent = () =>
    run(async () => {
      if (!composer) {
        await copyText(toQuote(item.text));
        toast.show(t("quoteCopied"));
        return;
      }
      composer.insertText(toQuote(item.text));
      await composer.focus();
    });

  const text = { color: theme.colors.foreground, fontSize: theme.fontSize?.base ?? 14, lineHeight: 21 };
  const muted = { color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 };

  return (
    <View
      style={{
        backgroundColor: theme.colors.surface1,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderLeftWidth: 4,
        borderLeftColor: palette[item.color],
        padding: 12,
        gap: 8,
      }}
    >
      <Text selectable style={text}>{item.text}</Text>
      {note === null ? (
        item.note ? <Text style={muted}>📝 {item.note}</Text> : null
      ) : (
        <TextInput
          autoFocus
          multiline
          value={note}
          onChangeText={setNote}
          placeholder={t("note")}
          placeholderTextColor={theme.colors.foregroundMuted}
          style={{ ...text, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, padding: 8 }}
        />
      )}
      {showSource ? (
        <Text style={muted} numberOfLines={1}>
          {[item.workspaceName, item.agentTitle, item.createdAt.slice(0, 10)].filter(Boolean).join(" · ")}
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 }}>
        {COLORS.map((color, index) => (
          <Pressable
            key={color}
            accessibilityRole="button"
            accessibilityLabel={t("setColor", { number: index + 1 })}
            onPress={() => run(() => update({ id: item.id, color }))}
            style={{ padding: 4 }}
          >
            <View
              style={{
                width: 14,
                height: 14,
                borderRadius: 7,
                backgroundColor: palette[color],
                borderWidth: item.color === color ? 2 : 0,
                borderColor: theme.colors.foreground,
              }}
            />
          </Pressable>
        ))}
        <Action
          theme={theme}
          icon={note === null ? "Pencil" : "Check"}
          label={note === null ? t("note") : t("saveNote")}
          onPress={() => {
            if (note === null) return setNote(item.note);
            void run(async () => {
              await update({ id: item.id, note: note.trim() });
              setNote(null);
            });
          }}
        />
        <Action theme={theme} icon="Quote" label={t("quote")} onPress={quoteToAgent} />
        <Action theme={theme} icon="Copy" label={t("copy")} onPress={() => run(() => copyText(item.text), t("copied"))} />
        {openAgent ? <Action theme={theme} icon="ExternalLink" label={t("source")} onPress={() => {
          requestFocus(item.id);
          openAgent(item.agentId);
        }} /> : null}
        <Action
          theme={theme}
          icon="Trash2"
          label={confirming ? t("confirmDelete") : t("delete")}
          onPress={() => {
            if (!confirming) return setConfirming(true);
            void run(() => remove({ id: item.id }));
          }}
        />
      </View>
    </View>
  );
}

interface ListProps {
  theme: Theme;
  compact: boolean;
  /** Limits the list to one agent; omit to show everything. */
  source?: { agentId: string };
  openAgent?: OpenAgent;
}

function HighlightList({ theme, compact, source, openAgent }: ListProps) {
  const { t } = useTranslation(messages);
  const query = useHighlights();
  const add = useRpc(addHighlight);
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [color, setColor] = useState<HighlightColor | null>(null);
  const [draft, setDraft] = useState("");

  const needle = search.trim().toLowerCase();
  const palette = query.data?.palette ?? DEFAULT_PALETTE;
  const items = (query.data?.items ?? []).filter(
    (i) =>
      (!source || i.agentId === source.agentId) &&
      (!color || i.color === color) &&
      (!needle || [i.text, i.note, i.agentTitle, i.workspaceName].join("\n").toLowerCase().includes(needle)),
  );

  const input = {
    color: theme.colors.foreground,
    backgroundColor: theme.colors.surface1,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: theme.fontSize?.base ?? 14,
  } as const;
  const muted = { color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 };

  const addDraft = async () => {
    if (!source || !draft.trim()) return;
    try {
      // The server keeps one copy, so a repeat is harmless.
      await add({ text: draft, agentId: source.agentId, agentTitle: "", workspaceId: "", workspaceName: "" });
      setDraft("");
      emitChanged();
    } catch (error) {
      toast.show(error instanceof Error ? error.message : String(error), { variant: "error" });
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.surface0 }}
      contentContainerStyle={{ padding: compact ? 12 : 16, gap: 10 }}
      keyboardShouldPersistTaps="handled"
    >
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder={t("search")}
        placeholderTextColor={theme.colors.foregroundMuted}
        style={input}
      />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {[null, ...COLORS].map((value, number) => (
          <Pressable
            key={value ?? "all"}
            accessibilityRole="button"
            accessibilityLabel={value ? t("onlyColor", { number }) : t("allColors")}
            onPress={() => setColor(value)}
            style={{ padding: 4, borderRadius: 8, backgroundColor: color === value ? theme.colors.surface1 : "transparent" }}
          >
            {value ? (
              <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: palette[value] }} />
            ) : (
              <Text style={muted}>{t("all")}</Text>
            )}
          </Pressable>
        ))}
        <View style={{ flex: 1 }} />
        {items.length ? (
          <Action
            theme={theme}
            icon="FileDown"
            label={t("copyMarkdown")}
            onPress={() => void copyText(toMarkdown(items, t("markdownNote"))).then(() => toast.show(t("copiedCount", { count: items.length })))}
          />
        ) : null}
      </View>
      {source ? (
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={addDraft}
            placeholder={t("addPlaceholder")}
            placeholderTextColor={theme.colors.foregroundMuted}
            style={{ ...input, flex: 1 }}
          />
          <Action theme={theme} icon="Plus" label={t("add")} onPress={addDraft} />
        </View>
      ) : null}
      {query.isError ? (
        <Text style={{ color: theme.colors.foreground }}>{t("loadFailed", { error: query.error.message })}</Text>
      ) : query.isPending ? (
        <Text style={muted}>{t("loading")}</Text>
      ) : items.length === 0 ? (
        <Text style={muted}>
          {needle || color ? t("noMatch") : t("empty")}
        </Text>
      ) : (
        items.map((item) => (
          <Card key={item.id} item={item} theme={theme} openAgent={openAgent} showSource={!source} />
        ))
      )}
    </ScrollView>
  );
}

export function HighlightsScreen({ theme, layout, navigation }: PluginScreenProps) {
  return (
    <HighlightList
      theme={theme}
      compact={layout.compact}
      openAgent={navigation ? (agentId) => navigation.openAgent({ agentId }) : undefined}
    />
  );
}

export function HighlightsPanel({ theme, layout, params }: PluginAgentPanelProps) {
  return <HighlightList theme={theme} compact={layout.compact} source={{ agentId: params.agentId }} />;
}

export function HighlightsPopover({ theme, layout, agentId }: PluginComposerPillPopoverProps) {
  return (
    <View style={{ height: layout.compact ? 480 : 420, minHeight: 0 }}>
      <HighlightList theme={theme} compact source={{ agentId }} />
    </View>
  );
}
