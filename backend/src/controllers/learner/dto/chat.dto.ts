import { z } from "zod";

export const StartChatSchema = z.union([
  z.object({ lesson_id: z.string().min(1), persona_id: z.undefined().optional() }),
  z.object({ persona_id: z.string().min(1), lesson_id: z.undefined().optional() }),
]);
export const ChatMessageSchema = z.object({ text: z.string().trim().min(1).max(600) });

export interface Feedback { tunog_tao_score: number; what_sounded_natural: string; what_sounded_textbook: string; better_version: string }

export namespace SendChatMessage {
  export type params = { sessionId: string };
  export type body = z.infer<typeof ChatMessageSchema>;
  export interface response {
    user_message: { id: number; sender: "user"; text: string; tunog_tao_score: number; feedback: Feedback; created_at: string };
    persona_message: { id: number; sender: "persona"; text: string; created_at: string };
    user_turns: number;
  }
  export interface error { message: string }
}
export namespace FinishChat {
  export type params = { sessionId: string };
  export interface response {
    final_score: number; passed: boolean; summary: string; status: string;
    lesson_result: Record<string, unknown> | null;
  }
  export interface error { message: string }
}
