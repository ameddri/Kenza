import type { ChatMessage, Vibe } from "./types";

/** Each club room keeps its own conversation history with a companion. */
export type ChatRoom = "lounge" | "parlor";

export function parseRoom(value: unknown): ChatRoom {
  return value === "parlor" ? "parlor" : "lounge";
}

export type ChatRow = {
  id: string;
  sender: string;
  content: string;
  vibe: Vibe;
  created_at: string;
  card_kind?: string | null;
  card_ref?: string | null;
  card_title?: string | null;
};

export function mapMessages(rows: ChatRow[]): ChatMessage[] {
  return rows.map((row) => ({
    id: row.id,
    sender: row.sender === "member" ? "member" : "soraya",
    content: row.content,
    vibe: row.vibe,
    createdAt: String(row.created_at),
    card:
      (row.card_kind === "task" || row.card_kind === "file") && row.card_ref && row.card_title
        ? { kind: row.card_kind, id: row.card_ref, title: row.card_title }
        : undefined,
  }));
}
