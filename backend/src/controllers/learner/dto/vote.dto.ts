import { z } from "zod";
export const VoteSchema = z.object({
  choice: z.enum(["a", "b", "both_ok", "neither"]),
});
export namespace CastVote {
  export type params = { pairId: string };
  export type body = z.infer<typeof VoteSchema>;
  export interface response {
    tally: import("../../../utils/voteTally.js").Tally;
    weight: number;
    badges: unknown[];
  }
  export interface error {
    message: string;
  }
}
