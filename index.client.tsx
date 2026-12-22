import type { PluginClientContext, PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { emitChanged } from "./client/changes";
import { ColorSettings } from "./client/colors";
import { HighlightsPanel, HighlightsScreen } from "./client/list";
import { messages } from "./client/messages";
import { HighlightsPill } from "./client/pill";
import { startPainting } from "./client/paint";
import { installSelectionButton } from "./client/web";
import { addHighlight } from "./shared/highlights";

function HighlightsItem({ currentScreen, openScreen }: PluginSidebarItemProps) {
  return (
    <SidebarRow
      icon="Highlighter"
      active={currentScreen?.screenId === "all"}
      onPress={() => openScreen({ screenId: "all" })}
    />
  );
}

export default function contribute(client: PluginClientContext) {
  const painting = startPainting(client);
  const removers = [
    painting.remove,
    client.addSettingsScreen({ id: "colors", title: messages.message("colorsTitle"), icon: "Palette", Component: ColorSettings }),
    client.addScreen({ id: "all", title: "Highlighter", Component: HighlightsScreen }),
    client.addSidebarHeaderItem({ id: "all", title: "Highlighter", Component: HighlightsItem }),
    client.addAgentPanel({
      id: "agent",
      title: "Highlighter",
      icon: "Highlighter",
      locations: ["workspace", "explorer"],
      Component: HighlightsPanel,
    }),
    client.addComposerPillItem({ id: "count", title: "Highlighter", Component: HighlightsPill }),
    client.addCommandCenterItem({
      id: "open-all",
      title: "Highlighter",
      icon: "Highlighter",
      keywords: ["highlight", "highlights", "하이라이트", "형광펜"],
      context: "global",
      onSelect({ openScreen }) {
        openScreen({ screenId: "all" });
      },
    }),
    client.addSlashCommand({
      name: "hl",
      description: messages.message("slashDescription"),
      argumentHint: messages.message("slashHint"),
      context: "agent",
      async onSubmit({ args, agent, workspace, rpc, openScreen }) {
        if (!args.trim()) return openScreen({ screenId: "all" });
        await rpc(addHighlight, {
          text: args,
          agentId: agent.id,
          agentTitle: agent.title ?? "",
          workspaceId: workspace.id,
          workspaceName: workspace.name ?? "",
        });
        emitChanged();
      },
    }),
    installSelectionButton(async (text, anchor, color) => {
      try {
        const { duplicate } = await client.rpc(addHighlight, {
          text,
          color,
          agentId: anchor.agentId,
          agentTitle: anchor.agentTitle,
          workspaceId: anchor.workspaceId,
          workspaceName: anchor.workspaceName,
        });
        emitChanged();
        return client.i18n.t(messages, duplicate ? "recolored" : "saved");
      } catch (error) {
        console.error("[poby-highlights] save failed", error);
        return client.i18n.t(messages, "saveFailed");
      }
    }, painting.palette, (key, number) =>
      key === "save" ? client.i18n.t(messages, "save") : client.i18n.t(messages, "saveColor", { number: number! }),
    ),
  ];
  return () => {
    for (const remove of removers.reverse()) remove();
  };
}
