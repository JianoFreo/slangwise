// Phase 4 replaces this with the Claude-backed grader.
export interface AiGrade { is_correct: boolean; tunog_tao_score: number; feedback: string }
export async function aiGradeFreeText(_args: {
  user_id: string; type: string; prompt: string; answer: string; reference: string | null; textbook: string | null; language_code: string;
}): Promise<AiGrade | null> {
  return null;
}
