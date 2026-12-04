export type CategoryType = "음식" | "여가" | "일상" | "공부";
export type EnvironmentFilter = "무관" | "실내" | "실외";
export type ScreenId =
  | "home"
  | "categories"
  | "conditions"
  | "results"
  | "random"
  | "history";

export interface ChoiceRow {
  id: string;
  title: string;
  category: string;
  description: string;
  mood_tags: string[];
  price_krw: number;
  estimated_minutes: number;
  environment: string;
  recommendation_reason: string;
  created_at: string;
}

export interface DecisionHistoryRow {
  id: string;
  user_id: string;
  choice_id: string | null;
  selected_title: string;
  category: string;
  selected_mood: string | null;
  budget_limit_krw: number | null;
  available_minutes: number | null;
  environment: string | null;
  decision_type: string;
  satisfaction: number | null;
  decided_at: string;
}

export interface DecisionConditions {
  category: CategoryType | "전체";
  selectedMood: string;
  budgetLimitKrw: number; // -1 means unlimited
  availableMinutes: number; // -1 means unlimited
  environment: EnvironmentFilter;
}

export interface RecommendationResult {
  matches: ChoiceRow[];
  alternatives: ChoiceRow[];
  hasExactMatches: boolean;
}
