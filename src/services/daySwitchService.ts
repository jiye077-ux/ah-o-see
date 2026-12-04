import { supabase } from "../lib/supabase";
import type {
  ChoiceRow,
  DecisionConditions,
  DecisionHistoryRow,
  RecommendationResult,
} from "../types/database";

export interface ServiceError {
  code?: string;
  userMessage: string;
  isAnonymousDisabled?: boolean;
  isNetworkError?: boolean;
}

export function toKoreanError(err: unknown, fallbackMessage: string): ServiceError {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      code: "OFFLINE",
      userMessage: "인터넷 연결이 원활하지 않아요. 네트워크 연결 상태를 확인해 주세요.",
      isNetworkError: true,
    };
  }

  const raw = err as { code?: string; message?: string; status?: number } | null;
  const msg = raw?.message ?? "";
  const code = raw?.code ?? "";

  if (
    msg.includes("Failed to fetch") ||
    msg.includes("NetworkError") ||
    msg.includes("fetch")
  ) {
    return {
      code: code || "NETWORK_ERROR",
      userMessage: "Supabase 서버와 연결할 수 없어요. 네트워크 연결을 확인한 뒤 다시 시도해 주세요.",
      isNetworkError: true,
    };
  }

  if (code === "anonymous_provider_disabled" || msg.includes("Anonymous sign-ins are disabled")) {
    return {
      code: "anonymous_provider_disabled",
      userMessage:
        "익명 로그인이 아직 켜져 있지 않아요. Supabase 대시보드(Authentication > Providers > Anonymous Sign-Ins)를 활성화하면 내 기록이 저장됩니다.",
      isAnonymousDisabled: true,
    };
  }

  if (code === "42501" || msg.includes("row-level security")) {
    return {
      code: "42501",
      userMessage:
        "로그인 세션이 없어 기록을 저장할 수 없어요. Supabase 익명 로그인 설정을 확인한 뒤 다시 시도해 주세요.",
      isAnonymousDisabled: true,
    };
  }

  return {
    code,
    userMessage: fallbackMessage,
  };
}

export async function ensureAnonymousSession(): Promise<{
  userId: string | null;
  error: ServiceError | null;
}> {
  try {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      return {
        userId: null,
        error: toKoreanError(sessionError, "로그인 세션을 확인하지 못했어요. 잠시 후 다시 시도해 주세요."),
      };
    }

    if (sessionData.session?.user?.id) {
      return { userId: sessionData.session.user.id, error: null };
    }

    const { data: anonData, error: anonError } = await supabase.auth.signInAnonymously();
    if (anonError) {
      return {
        userId: null,
        error: toKoreanError(anonError, "익명 로그인에 실패했어요. 잠시 후 다시 시도해 주세요."),
      };
    }

    return { userId: anonData.user?.id ?? null, error: null };
  } catch (err) {
    return {
      userId: null,
      error: toKoreanError(err, "Supabase 연결에 실패했어요. 잠시 후 다시 시도해 주세요."),
    };
  }
}

export async function fetchAllChoices(): Promise<{
  data: ChoiceRow[];
  error: ServiceError | null;
}> {
  try {
    const { data, error } = await supabase
      .from("choices")
      .select(
        "id, title, category, description, mood_tags, price_krw, estimated_minutes, environment, recommendation_reason, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      return {
        data: [],
        error: toKoreanError(error, "추천 데이터를 불러오지 못했어요. 다시 시도해 주세요."),
      };
    }

    return { data: (data ?? []) as ChoiceRow[], error: null };
  } catch (err) {
    return {
      data: [],
      error: toKoreanError(err, "추천 데이터를 조회하는 중 연결 오류가 발생했어요."),
    };
  }
}

function deduplicateByTitleAndCategory(rows: ChoiceRow[]): ChoiceRow[] {
  const seen = new Set<string>();
  const unique: ChoiceRow[] = [];
  for (const row of rows) {
    const key = `${row.category}::${row.title}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(row);
    }
  }
  return unique;
}

export async function fetchFilteredRecommendations(
  conditions: DecisionConditions
): Promise<{
  result: RecommendationResult;
  error: ServiceError | null;
}> {
  try {
    let query = supabase
      .from("choices")
      .select(
        "id, title, category, description, mood_tags, price_krw, estimated_minutes, environment, recommendation_reason, created_at"
      );

    if (conditions.category !== "전체") {
      query = query.eq("category", conditions.category);
    }
    if (conditions.budgetLimitKrw >= 0) {
      query = query.lte("price_krw", conditions.budgetLimitKrw);
    }
    if (conditions.availableMinutes > 0) {
      query = query.lte("estimated_minutes", conditions.availableMinutes);
    }
    if (conditions.environment !== "무관") {
      query = query.eq("environment", conditions.environment);
    }
    if (conditions.selectedMood && conditions.selectedMood !== "전체") {
      query = query.contains("mood_tags", [conditions.selectedMood]);
    }

    const { data, error } = await query.order("created_at", { ascending: false });

    if (error) {
      return {
        result: { matches: [], alternatives: [], hasExactMatches: false },
        error: toKoreanError(error, "조건에 맞는 추천을 불러오지 못했어요. 다시 시도해 주세요."),
      };
    }

    const uniqueMatches = deduplicateByTitleAndCategory((data ?? []) as ChoiceRow[]);

    if (uniqueMatches.length > 0) {
      return {
        result: {
          matches: uniqueMatches.slice(0, 3),
          alternatives: [],
          hasExactMatches: true,
        },
        error: null,
      };
    }

    // No exact matches: query relaxed alternatives from Supabase choices
    let altQuery = supabase
      .from("choices")
      .select(
        "id, title, category, description, mood_tags, price_krw, estimated_minutes, environment, recommendation_reason, created_at"
      );

    if (conditions.category !== "전체") {
      altQuery = altQuery.eq("category", conditions.category);
    } else if (conditions.environment !== "무관") {
      altQuery = altQuery.eq("environment", conditions.environment);
    }

    const { data: altData, error: altError } = await altQuery.order("created_at", {
      ascending: false,
    });

    if (altError) {
      return {
        result: { matches: [], alternatives: [], hasExactMatches: false },
        error: toKoreanError(altError, "대체 선택지를 불러오지 못했어요."),
      };
    }

    let uniqueAlts = deduplicateByTitleAndCategory((altData ?? []) as ChoiceRow[]);
    if (uniqueAlts.length === 0) {
      const { data: allData } = await supabase
        .from("choices")
        .select(
          "id, title, category, description, mood_tags, price_krw, estimated_minutes, environment, recommendation_reason, created_at"
        )
        .limit(12);
      uniqueAlts = deduplicateByTitleAndCategory((allData ?? []) as ChoiceRow[]);
    }

    // Score alternatives by closeness to user's mood/budget/time/env
    const scoredAlts = [...uniqueAlts].sort((a, b) => {
      const score = (c: ChoiceRow) => {
        let s = 0;
        if (conditions.selectedMood && c.mood_tags?.includes(conditions.selectedMood)) s += 3;
        if (conditions.environment === "무관" || c.environment === conditions.environment) s += 2;
        if (conditions.budgetLimitKrw < 0 || c.price_krw <= conditions.budgetLimitKrw) s += 1;
        if (conditions.availableMinutes < 0 || c.estimated_minutes <= conditions.availableMinutes)
          s += 1;
        return s;
      };
      return score(b) - score(a);
    });

    return {
      result: {
        matches: [],
        alternatives: scoredAlts.slice(0, 3),
        hasExactMatches: false,
      },
      error: null,
    };
  } catch (err) {
    return {
      result: { matches: [], alternatives: [], hasExactMatches: false },
      error: toKoreanError(err, "추천 조회 중 네트워크 오류가 발생했어요."),
    };
  }
}

export async function saveDecisionToHistory(params: {
  userId: string;
  choice: ChoiceRow;
  conditions: DecisionConditions;
  decisionType: "recommended" | "random";
}): Promise<{
  record: DecisionHistoryRow | null;
  error: ServiceError | null;
}> {
  try {
    const payload = {
      user_id: params.userId,
      choice_id: params.choice.id,
      selected_title: params.choice.title,
      category: params.choice.category,
      selected_mood:
        params.conditions.selectedMood && params.conditions.selectedMood !== "전체"
          ? params.conditions.selectedMood
          : params.choice.mood_tags?.[0] ?? null,
      budget_limit_krw:
        params.conditions.budgetLimitKrw >= 0
          ? params.conditions.budgetLimitKrw
          : params.choice.price_krw,
      available_minutes:
        params.conditions.availableMinutes > 0
          ? params.conditions.availableMinutes
          : params.choice.estimated_minutes,
      environment:
        params.conditions.environment !== "무관"
          ? params.conditions.environment
          : params.choice.environment,
      decision_type: params.decisionType,
    };

    const { data, error } = await supabase
      .from("decision_history")
      .insert(payload)
      .select(
        "id, user_id, choice_id, selected_title, category, selected_mood, budget_limit_krw, available_minutes, environment, decision_type, satisfaction, decided_at"
      )
      .single();

    if (error) {
      // Fallback if DB check constraint expects 'manual' instead of 'recommended'
      if (error.code === "23514" && params.decisionType === "recommended") {
        const retry = await supabase
          .from("decision_history")
          .insert({ ...payload, decision_type: "manual" })
          .select(
            "id, user_id, choice_id, selected_title, category, selected_mood, budget_limit_krw, available_minutes, environment, decision_type, satisfaction, decided_at"
          )
          .single();
        if (!retry.error && retry.data) {
          return { record: retry.data as DecisionHistoryRow, error: null };
        }
      }

      return {
        record: null,
        error: toKoreanError(error, "선택 기록을 저장하지 못했어요. 잠시 후 다시 시도해 주세요."),
      };
    }

    return { record: data as DecisionHistoryRow, error: null };
  } catch (err) {
    return {
      record: null,
      error: toKoreanError(err, "기록 저장 중 네트워크 오류가 발생했어요."),
    };
  }
}

export async function fetchUserDecisionHistory(userId: string): Promise<{
  data: DecisionHistoryRow[];
  error: ServiceError | null;
}> {
  try {
    const { data, error } = await supabase
      .from("decision_history")
      .select(
        "id, user_id, choice_id, selected_title, category, selected_mood, budget_limit_krw, available_minutes, environment, decision_type, satisfaction, decided_at"
      )
      .eq("user_id", userId)
      .order("decided_at", { ascending: false });

    if (error) {
      return {
        data: [],
        error: toKoreanError(error, "나의 결정 기록을 불러오지 못했어요."),
      };
    }

    return { data: (data ?? []) as DecisionHistoryRow[], error: null };
  } catch (err) {
    return {
      data: [],
      error: toKoreanError(err, "기록 조회 중 네트워크 오류가 발생했어요."),
    };
  }
}

export async function updateDecisionSatisfaction(params: {
  recordId: string;
  userId: string;
  satisfaction: number;
}): Promise<{
  record: DecisionHistoryRow | null;
  error: ServiceError | null;
}> {
  try {
    const { data, error } = await supabase
      .from("decision_history")
      .update({ satisfaction: params.satisfaction })
      .eq("id", params.recordId)
      .eq("user_id", params.userId)
      .select(
        "id, user_id, choice_id, selected_title, category, selected_mood, budget_limit_krw, available_minutes, environment, decision_type, satisfaction, decided_at"
      )
      .single();

    if (error) {
      return {
        record: null,
        error: toKoreanError(error, "만족도를 업데이트하지 못했어요. 다시 시도해 주세요."),
      };
    }

    return { record: data as DecisionHistoryRow, error: null };
  } catch (err) {
    return {
      record: null,
      error: toKoreanError(err, "만족도 저장 중 네트워크 오류가 발생했어요."),
    };
  }
}
