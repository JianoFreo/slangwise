// Shared types mirroring the backend DTOs.
export type Role = "admin" | "contributor" | "learner";
export type Register = "formal" | "casual" | "taglish" | "genz";
export type SpellingStyle = "standard" | "casual_chat" | "textspeak" | "genz" | "tita_fb" | "lolo_caps" | "jejemon";
export type LearningGoal = "family" | "partner" | "travel" | "work" | "roots" | "fun";
export type EntryCategory =
  | "phrase" | "slang" | "particle" | "spelling_variant" | "laugh" | "hidden_meaning" | "code_switch" | "example_dialogue";
export type EntryStatus = "draft" | "pending_review" | "approved" | "rejected" | "stale";
export type EntrySource = "admin" | "contributor" | "import" | "ai_draft" | "learner_suggestion";
export type SlangStatus = "current" | "dated" | "ironic" | "na";
export type CourseStatus = "draft" | "in_review" | "published" | "archived";
export type CourseType = "full_path" | "language_track" | "mini_course";
export type CourseCategory = "survival" | "relationships" | "modern" | "culture" | "work";
export type CourseLevel = "turista" | "balikbayan" | "kapitbahay" | "barkada" | "pinoy_na_pinoy";
export type ExerciseType =
  | "textbook_vs_totoo" | "fix_the_textbook" | "fill_particle" | "decode_text" | "reply_to_gc"
  | "hidden_meaning" | "pick_the_laugh" | "listen_and_choose" | "translate_casual";

export const REGISTERS: { value: Register; label: string }[] = [
  { value: "formal", label: "Formal" },
  { value: "casual", label: "Casual" },
  { value: "taglish", label: "Taglish" },
  { value: "genz", label: "Gen Z" },
];
export const SPELLING_STYLES: { value: SpellingStyle; label: string; sample: string }[] = [
  { value: "standard", label: "Standard", sample: "Hindi na ako pupunta." },
  { value: "casual_chat", label: "Casual", sample: "Di na ko pupunta" },
  { value: "textspeak", label: "Textspeak", sample: "d n q ppnta" },
  { value: "genz", label: "Gen Z", sample: "di na ko pupunta fr 😭" },
  { value: "tita_fb", label: "Tita FB", sample: "Hindi na ako pupunta.. God bless.. 🙏🙏" },
  { value: "lolo_caps", label: "Lolo CAPS", sample: "HINDI NA AKO PUPUNTA" },
  { value: "jejemon", label: "Jejemon", sample: "D2 n LnG AqOuH" },
];
export const CATEGORIES: EntryCategory[] = [
  "phrase", "slang", "particle", "spelling_variant", "laugh", "hidden_meaning", "code_switch", "example_dialogue",
];
export const EXERCISE_TYPES: { value: ExerciseType; label: string; freeText: boolean }[] = [
  { value: "textbook_vs_totoo", label: "Textbook vs Totoo", freeText: false },
  { value: "fill_particle", label: "Fill the particle", freeText: false },
  { value: "decode_text", label: "Decode the text", freeText: false },
  { value: "hidden_meaning", label: "Hidden meaning", freeText: false },
  { value: "pick_the_laugh", label: "Pick the laugh", freeText: false },
  { value: "listen_and_choose", label: "Listen and choose", freeText: false },
  { value: "reply_to_gc", label: "Reply to the GC", freeText: false },
  { value: "fix_the_textbook", label: "Fix the textbook", freeText: true },
  { value: "translate_casual", label: "Translate casually", freeText: true },
];
export const LEVEL_LABEL: Record<CourseLevel, string> = {
  turista: "Turista", balikbayan: "Balikbayan", kapitbahay: "Kapitbahay", barkada: "Barkada", pinoy_na_pinoy: "Pinoy na Pinoy",
};

export interface SafeUser {
  user_id: string;
  username: string;
  email: string;
  display_name: string | null;
  role: Role;
  account_status: "active" | "deactivated";
  home_language: string | null;
  learning_goal: LearningGoal | null;
  learning_language?: string | null;
  xp: number;
  streak_days: number;
  last_active_date: string | null;
  contributor_languages: string[];
  onboarded: boolean;
}
export interface StreakSummary {
  current: number;
  longest: number;
  today_done: boolean;
  at_risk: boolean;
  week: { date: string; active: boolean }[];
}
export interface AuthResponse { token: string; user: SafeUser; role: Role }

export interface Language {
  language_code: string;
  name: string;
  region: string | null;
  description: string | null;
  status: "live" | "beta" | "coming_soon";
}

export interface DatasetEntry {
  entry_id: string;
  language_code: string;
  text: string;
  standard_form: string | null;
  meaning_en: string | null;
  register: Register;
  spelling_style: SpellingStyle;
  category: EntryCategory;
  context: string | null;
  tags: string[];
  slang_status: SlangStatus;
  source: EntrySource;
  status: EntryStatus;
  review_note: string | null;
  naturalness_score: string | null;
  created_by: string | null;
  created_by_name?: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface EntryHistory {
  id: number;
  entry_id: string;
  changed_by: string | null;
  changed_by_name: string | null;
  action: string;
  before: Partial<DatasetEntry> | null;
  after: Partial<DatasetEntry> | null;
  created_at: string;
}

export interface Course {
  course_id: string;
  language_code: string;
  language_name?: string;
  language_status?: Language["status"];
  title: string;
  slug: string;
  description: string | null;
  course_type: CourseType;
  category: CourseCategory;
  level: CourseLevel;
  estimated_days: number;
  cover_emoji: string;
  certificate_title: string | null;
  status: CourseStatus;
  version: number;
  lesson_count?: number;
  completed_count?: number;
  enrolled?: boolean;
  enrollment_status?: "active" | "completed" | "dropped" | null;
}
export interface ExerciseContent {
  options?: string[];
  answer?: string;
  accepted?: string[];
  explanation?: string;
  textbook?: string;
  totoo?: string;
  sentence?: string;
  speak_text?: string;
  gc_messages?: { from: string; text: string }[];
  reference?: string;
}
export interface Exercise {
  exercise_id: string;
  lesson_id: string;
  type: ExerciseType;
  prompt: string;
  content: ExerciseContent;
  linked_entry_ids: string[];
  ai_graded: boolean;
  display_order: number;
}
export interface Lesson {
  lesson_id: string;
  unit_id: string;
  title: string;
  intro_md: string | null;
  xp_reward: number;
  display_order: number;
  is_boss: boolean;
  boss_persona_id: string | null;
  boss_pass_score: number;
  boss_min_turns: number;
  exercises?: Exercise[];
  exercise_count?: number;
  status?: "locked" | "available" | "started" | "completed";
  best_score?: number;
  persona?: Persona | null;
}
export interface Unit {
  unit_id: string;
  course_id: string;
  title: string;
  situation: string | null;
  display_order: number;
  lessons: Lesson[];
}
export interface CourseTree extends Course { units: Unit[]; path_courses?: Course[]; certificate?: Certificate | null }

export interface Persona {
  persona_id: string;
  name: string;
  language_code: string;
  register: Register;
  spelling_style: SpellingStyle;
  system_prompt?: string;
  scenario: string;
  opening_line: string | null;
  avatar_emoji: string;
  status: "active" | "inactive";
}
export interface MessageFeedback {
  tunog_tao_score: number;
  what_sounded_natural: string;
  what_sounded_textbook: string;
  better_version: string;
}
export interface ChatMessage {
  id: number;
  sender: "user" | "persona";
  text: string;
  tunog_tao_score: number | null;
  feedback: MessageFeedback | null;
  created_at: string;
}
export interface ChatSession {
  session_id: string;
  persona_id: string;
  lesson_id: string | null;
  status: "open" | "passed" | "failed" | "closed";
  final_score: number | null;
  summary: string | null;
  persona: Persona;
  messages: ChatMessage[];
  boss?: { pass_score: number; min_turns: number; lesson_title: string; course_id: string } | null;
  is_sandbox?: boolean;
}
export interface Certificate {
  certificate_id: string;
  user_id?: string;
  course_id: string;
  title: string;
  final_score: number;
  issued_at: string;
  course_title?: string;
  display_name?: string;
  language_name?: string;
  cover_emoji?: string;
}
export interface Badge { badge_code: string; name: string; description: string; emoji: string; awarded_at?: string }
export interface Level { code: string; name: string; xp: number; next_level: string | null; xp_to_next: number; progress: number }

export interface AttemptResult {
  is_correct: boolean;
  tunog_tao_score: number | null;
  feedback: string | null;
  explanation: string | null;
  correct_answer: string | null;
  textbook: string | null;
  totoo: string | null;
  graded_by: "exact" | "ai" | "rule";
}
export interface LessonCompleteResult {
  score: number;
  passed: boolean;
  xp_earned: number;
  total_xp: number;
  streak_days: number;
  streak_extended: boolean;
  new_badges: Badge[];
  course_completed: boolean;
  certificate: Certificate | null;
}

export interface VotePair {
  pair_id: string;
  language_code: string;
  prompt_en: string;
  option_a: string;
  option_b: string;
  source_a: string;
  source_b: string;
  status: "open" | "closed";
  promoted_entry_id?: string | null;
  linked_entry_id?: string | null;
  created_at?: string;
  tally?: VoteTally;
  naturalness_a?: number | null;
  naturalness_b?: number | null;
}
export interface VoteTally { a: number; b: number; both_ok: number; neither: number; total_weight: number; voters: number }
export const SLANG_STATUSES: SlangStatus[] = ["current", "dated", "ironic", "na"];
export const ENTRY_STATUSES: EntryStatus[] = ["draft", "pending_review", "approved", "rejected", "stale"];
export const ENTRY_SOURCES: EntrySource[] = ["admin", "contributor", "import", "ai_draft", "learner_suggestion"];

// ===== AI tool outputs =====
export interface TranslateResult { translation: string; alternatives: string[]; notes: string[]; sources?: { label: string; url: string }[] }
export interface DetectResult {
  score: number;
  verdict: string;
  stiff_spans: { text: string; why: string; casual_rewrite: string }[];
}
export interface NormalizeResult {
  detected_language: string;
  standard_form: string;
  meaning_en: string;
  tokens: { original: string; normalized: string; note: string }[];
}
export interface LaughResult { laugh: string; meaning: string }
