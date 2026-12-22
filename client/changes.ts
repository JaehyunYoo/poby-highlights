// Tells mounted lists to refetch after a write made anywhere in this client.
const listeners = new Set<() => void>();

export function onChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function emitChanged(): void {
  for (const listener of listeners) listener();
}
