import "express";

declare global {
  namespace Express {
    interface Request {
      user?: {
        user_id: string;
        username: string;
        role: "admin" | "contributor" | "learner";
        display_name: string | null;
        contributor_languages: string[];
      };
    }
  }
}
export {};
