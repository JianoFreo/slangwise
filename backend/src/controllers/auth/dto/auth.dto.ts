import { z } from "zod";

export const SignupSchema = z.object({
  username: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9_.]+$/, "Letters, numbers, _ and . only"),
  email: z.string().trim().email(),
  password: z.string().min(8).max(100),
  display_name: z.string().trim().min(1).max(60).optional(),
  learning_language: z.string().trim().min(1, "Pick the language you want to learn").max(40),
});
export const GoogleAuthSchema = z.object({
  credential: z.string().min(20).max(4096),
  // sent from sign-up (step 1); a Google login without one leaves it for onboarding to ask
  learning_language: z.string().trim().min(1).max(40).optional(),
});
export const LoginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export interface SafeUser {
  user_id: string;
  username: string;
  email: string;
  display_name: string | null;
  role: "admin" | "contributor" | "learner";
  account_status: string;
  home_language: string | null;
  learning_language: string | null;
  learning_goal: string | null;
  xp: number;
  streak_days: number;
  last_active_date: string | null;
  contributor_languages: string[];
  onboarded: boolean;
}

export namespace Signup {
  export type body = z.infer<typeof SignupSchema>;
  export interface response { token: string; user: SafeUser; role: SafeUser["role"] }
  export interface error { message: string; issues?: { path: string; message: string }[] }
}
export namespace GoogleAuth {
  export type body = z.infer<typeof GoogleAuthSchema>;
  export interface response { token: string; user: SafeUser; role: SafeUser["role"]; created: boolean }
  export interface error { message: string; issues?: { path: string; message: string }[] }
}
export namespace Login {
  export type body = z.infer<typeof LoginSchema>;
  export interface response { token: string; user: SafeUser; role: SafeUser["role"] }
  export interface error { message: string; issues?: { path: string; message: string }[] }
}
export namespace Me {
  export interface response { user: SafeUser }
  export interface error { message: string }
}
