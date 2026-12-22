import { useRpc } from "@getpaseo/plugin/client";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { listHighlights } from "../shared/highlights";
import { onChanged } from "./changes";

export function useHighlights() {
  const list = useRpc(listHighlights);
  const query = useQuery({
    queryKey: ["poby-highlights"],
    queryFn: () => list({}),
  });
  const { refetch } = query;
  useEffect(() => onChanged(() => void refetch()), [refetch]);
  return query;
}
