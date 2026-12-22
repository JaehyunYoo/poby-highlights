import { type PluginComposerPillItemProps, useAgent, useWorkspace } from "@getpaseo/plugin/client";
import { ComposerPill } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { HighlightsPopover } from "./list";
import { useHighlights } from "./use-highlights";
import { registerAnchor } from "./web";

export function HighlightsPill({ agentId, workspaceId, theme, openPopover }: PluginComposerPillItemProps) {
  const ref = useRef<View>(null);
  const agentTitle = useAgent(agentId, (agent) => agent.title) ?? "";
  const workspaceName = useWorkspace(workspaceId, (workspace) => workspace.name) ?? "";
  const count = useHighlights().data?.items.filter((i) => i.agentId === agentId).length ?? 0;

  useEffect(() => {
    if (!ref.current) return;
    return registerAnchor({
      element: ref.current,
      agentId,
      agentTitle,
      workspaceId,
      workspaceName,
      colors: {
        background: theme.colors.surface1,
        foreground: theme.colors.foreground,
        border: theme.colors.border,
      },
    });
  }, [agentId, agentTitle, workspaceId, workspaceName, theme]);

  return (
    <View ref={ref} collapsable={false}>
      <ComposerPill
        icon="Highlighter"
        label={count ? `Highlighter ${count}` : "Highlighter"}
        onPress={() => openPopover(HighlightsPopover)}
      />
    </View>
  );
}
