import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Grid2x2,
  History,
  Home,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  WifiOff,
  X,
} from "lucide-react";
import { CategoriesScreen } from "./components/CategoriesScreen";
import { ConditionsScreen } from "./components/ConditionsScreen";
import { HistoryScreen } from "./components/HistoryScreen";
import { HomeScreen } from "./components/HomeScreen";
import { RandomScreen } from "./components/RandomScreen";
import { ResultsScreen } from "./components/ResultsScreen";
import { supabase } from "./lib/supabase";
import {
  ensureAnonymousSession,
  fetchAllChoices,
  fetchFilteredRecommendations,
  fetchUserDecisionHistory,
  saveDecisionToHistory,
  updateDecisionSatisfaction,
} from "./services/daySwitchService";
import type {
  CategoryType,
  ChoiceRow,
  DecisionConditions,
  DecisionHistoryRow,
  RecommendationResult,
  ScreenId,
} from "./types/database";

const DEFAULT_CONDITIONS: DecisionConditions = {
  category: "전체",
  selectedMood: "전체",
  budgetLimitKrw: -1,
  availableMinutes: -1,
  environment: "무관",
};

const NAV_ITEMS: { id: ScreenId; label: string; shortLabel: string; icon: typeof Home }[] = [
  { id: "home", label: "홈", shortLabel: "홈", icon: Home },
  { id: "categories", label: "카테고리", shortLabel: "카테고리", icon: Grid2x2 },
  { id: "conditions", label: "조건 입력", shortLabel: "조건", icon: SlidersHorizontal },
  { id: "results", label: "추천 결과", shortLabel: "추천", icon: Sparkles },
  { id: "random", label: "랜덤 결정", shortLabel: "랜덤", icon: Shuffle },
  { id: "history", label: "나의 기록", shortLabel: "기록", icon: History },
];

interface ToastMessage {
  type: "success" | "error";
  text: string;
}

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>("home");
  const [userId, setUserId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== "undefined" && navigator.onLine === false
  );

  // Choices & Realtime
  const [choices, setChoices] = useState<ChoiceRow[]>([]);
  const [isLoadingChoices, setIsLoadingChoices] = useState<boolean>(true);
  const [choicesError, setChoicesError] = useState<string | null>(null);

  // Category screen filter
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | "전체">("전체");

  // Conditions & Recommendation Results
  const [conditions, setConditions] = useState<DecisionConditions>(DEFAULT_CONDITIONS);
  const [recommendationResult, setRecommendationResult] = useState<RecommendationResult>({
    matches: [],
    alternatives: [],
    hasExactMatches: true,
  });
  const [isLoadingResults, setIsLoadingResults] = useState<boolean>(false);
  const [resultsError, setResultsError] = useState<string | null>(null);

  // Decision saving & History
  const [history, setHistory] = useState<DecisionHistoryRow[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [savingChoiceId, setSavingChoiceId] = useState<string | null>(null);
  const [lastSavedChoiceId, setLastSavedChoiceId] = useState<string | null>(null);
  const [updatingRecordId, setUpdatingRecordId] = useState<string | null>(null);

  // Feedback toast
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Network online/offline listeners
  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      showToast("error", "인터넷 연결이 끊어졌어요. 네트워크 상태를 확인해 주세요.");
    };
    const handleOnline = () => {
      setIsOffline(false);
    };
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [showToast]);

  // Initialize anonymous session
  const initAuth = useCallback(async () => {
    const { userId: uid, error } = await ensureAnonymousSession();
    if (error) {
      setAuthError(error.userMessage);
      setUserId(null);
    } else {
      setAuthError(null);
      setUserId(uid);
    }
  }, []);

  useEffect(() => {
    initAuth();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null);
      if (session?.user?.id) {
        setAuthError(null);
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [initAuth]);

  // Load choices initially
  const loadChoices = useCallback(async () => {
    setIsLoadingChoices(true);
    setChoicesError(null);
    const { data, error } = await fetchAllChoices();
    if (error) {
      setChoicesError(error.userMessage);
    } else {
      setChoices(data);
    }
    setIsLoadingChoices(false);
  }, []);

  useEffect(() => {
    loadChoices();
  }, [loadChoices]);

  // Load filtered recommendations
  const runRecommendationQuery = useCallback(async (targetConditions: DecisionConditions) => {
    setIsLoadingResults(true);
    setResultsError(null);
    const { result, error } = await fetchFilteredRecommendations(targetConditions);
    if (error) {
      setResultsError(error.userMessage);
    } else {
      setRecommendationResult(result);
    }
    setIsLoadingResults(false);
  }, []);

  // Re-run recommendations when navigating to results
  useEffect(() => {
    if (activeScreen === "results") {
      runRecommendationQuery(conditions);
    }
  }, [activeScreen, conditions, runRecommendationQuery]);

  // Realtime subscription on `choices` table for Home & Categories
  useEffect(() => {
    const channel = supabase
      .channel("day-switch-choices-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "choices" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newRow = payload.new as ChoiceRow;
            setChoices((prev) => [newRow, ...prev.filter((item) => item.id !== newRow.id)]);
          } else if (payload.eventType === "UPDATE") {
            const updatedRow = payload.new as ChoiceRow;
            setChoices((prev) =>
              prev.map((item) => (item.id === updatedRow.id ? updatedRow : item))
            );
          } else if (payload.eventType === "DELETE") {
            const oldRow = payload.old as { id?: string };
            if (oldRow?.id) {
              setChoices((prev) => prev.filter((item) => item.id !== oldRow.id));
            }
          }

          if (activeScreen === "results") {
            runRecommendationQuery(conditions);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeScreen, conditions, runRecommendationQuery]);

  // Load user's decision history ordered by decided_at desc
  const loadHistory = useCallback(async () => {
    if (!userId) {
      setHistory([]);
      return;
    }
    setIsLoadingHistory(true);
    setHistoryError(null);
    const { data, error } = await fetchUserDecisionHistory(userId);
    if (error) {
      setHistoryError(error.userMessage);
    } else {
      setHistory(data);
    }
    setIsLoadingHistory(false);
  }, [userId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleUpdateConditions = (patch: Partial<DecisionConditions>) => {
    setConditions((prev) => ({ ...prev, ...patch }));
  };

  const handleResetConditions = () => {
    setConditions(DEFAULT_CONDITIONS);
  };

  const handleSelectCategoryQuick = (category: CategoryType) => {
    setSelectedCategory(category);
    setActiveScreen("categories");
  };

  const handleApplyCategoryToConditions = (category: CategoryType | "전체") => {
    setConditions((prev) => ({ ...prev, category }));
    setActiveScreen("conditions");
  };

  const handleDecideChoice = async (
    choice: ChoiceRow,
    decisionType: "recommended" | "random"
  ) => {
    let activeUid = userId;
    if (!activeUid) {
      const retry = await ensureAnonymousSession();
      if (retry.userId) {
        activeUid = retry.userId;
        setUserId(retry.userId);
        setAuthError(null);
      } else {
        const msg =
          retry.error?.userMessage ??
          "익명 로그인 세션이 없어 기록을 저장할 수 없어요. Supabase 익명 로그인 설정을 확인해 주세요.";
        setAuthError(msg);
        showToast("error", msg);
        return;
      }
    }

    setSavingChoiceId(choice.id);
    const { record, error } = await saveDecisionToHistory({
      userId: activeUid,
      choice,
      conditions,
      decisionType,
    });
    setSavingChoiceId(null);

    if (error) {
      showToast("error", error.userMessage);
      return;
    }

    if (record) {
      setHistory((prev) => [record, ...prev]);
      setLastSavedChoiceId(choice.id);
      showToast(
        "success",
        `'${choice.title}' 선택이 나의 기록에 저장되었어요.`
      );
    }
  };

  const handleUpdateSatisfaction = async (recordId: string, score: number) => {
    if (!userId) {
      showToast("error", "로그인 세션을 확인한 뒤 다시 시도해 주세요.");
      return;
    }

    setUpdatingRecordId(recordId);
    const { record, error } = await updateDecisionSatisfaction({
      recordId,
      userId,
      satisfaction: score,
    });
    setUpdatingRecordId(null);

    if (error) {
      showToast("error", error.userMessage);
      return;
    }

    if (record) {
      setHistory((prev) => prev.map((item) => (item.id === recordId ? record : item)));
      showToast("success", `만족도 ${score}점이 저장되었어요.`);
    }
  };

  const navigateTo = (screen: ScreenId) => {
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#221C35] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/90 backdrop-blur-md border-b border-[#E7E1F2]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateTo("home")}
            className="text-base sm:text-lg font-bold tracking-tight text-[#221C35] whitespace-nowrap shrink-0 cursor-pointer"
          >
            DAY SWITCH
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="주요 화면"
            className="hidden md:flex items-center gap-5 text-sm font-medium text-[#5C5470]"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "text-[#7C5CFA] font-bold underline underline-offset-8 decoration-2"
                      : "hover:text-[#221C35]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo("random")}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#7C5CFA] hover:bg-[#6745EB] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              랜덤 스위치
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12 space-y-5">
        {isOffline && (
          <div className="rounded-2xl bg-[#FFF4F4] border border-[#F5CACA] px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-[#8F2D2D]">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>오프라인 상태입니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.</span>
          </div>
        )}

        {choicesError && (
          <div className="rounded-2xl bg-[#FFF4F4] border border-[#F5CACA] px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-[#8F2D2D]">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{choicesError}</span>
            </div>
            <button
              type="button"
              onClick={loadChoices}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-white border border-[#F5CACA] text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              다시 불러오기
            </button>
          </div>
        )}

        {activeScreen === "home" && (
          <HomeScreen
            choices={choices}
            isLoadingChoices={isLoadingChoices}
            conditions={conditions}
            onUpdateConditions={handleUpdateConditions}
            onNavigate={navigateTo}
            onSelectCategoryQuick={handleSelectCategoryQuick}
            onDecideChoice={(choice) => handleDecideChoice(choice, "recommended")}
            savingChoiceId={savingChoiceId}
            lastSavedChoiceId={lastSavedChoiceId}
            historyCount={history.length}
          />
        )}

        {activeScreen === "categories" && (
          <CategoriesScreen
            choices={choices}
            isLoading={isLoadingChoices}
            selectedCategory={selectedCategory}
            onChangeCategory={setSelectedCategory}
            onApplyCategoryToConditions={handleApplyCategoryToConditions}
            onDecideChoice={(choice) => handleDecideChoice(choice, "recommended")}
            savingChoiceId={savingChoiceId}
            lastSavedChoiceId={lastSavedChoiceId}
          />
        )}

        {activeScreen === "conditions" && (
          <ConditionsScreen
            conditions={conditions}
            onUpdateConditions={handleUpdateConditions}
            onResetConditions={handleResetConditions}
            onSubmitRecommend={() => navigateTo("results")}
            onSubmitRandom={() => navigateTo("random")}
          />
        )}

        {activeScreen === "results" && (
          <ResultsScreen
            conditions={conditions}
            result={recommendationResult}
            isLoading={isLoadingResults}
            errorMessage={resultsError}
            onRetry={() => runRecommendationQuery(conditions)}
            onNavigate={navigateTo}
            onResetConditionsAndRetry={() => {
              setConditions(DEFAULT_CONDITIONS);
              runRecommendationQuery(DEFAULT_CONDITIONS);
            }}
            onDecideChoice={(choice) => handleDecideChoice(choice, "recommended")}
            savingChoiceId={savingChoiceId}
            lastSavedChoiceId={lastSavedChoiceId}
          />
        )}

        {activeScreen === "random" && (
          <RandomScreen
            allChoices={choices}
            conditions={conditions}
            onDecideRandom={(choice) => handleDecideChoice(choice, "random")}
            isSaving={savingChoiceId !== null}
            lastSavedChoiceId={lastSavedChoiceId}
            onNavigate={navigateTo}
          />
        )}

        {activeScreen === "history" && (
          <HistoryScreen
            userId={userId}
            authError={authError}
            history={history}
            isLoading={isLoadingHistory}
            errorMessage={historyError}
            updatingRecordId={updatingRecordId}
            onRetryAuth={initAuth}
            onRefreshHistory={loadHistory}
            onUpdateSatisfaction={handleUpdateSatisfaction}
            onNavigate={navigateTo}
          />
        )}
      </main>

      {/* Non-blocking Feedback Toast */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50">
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 shadow-lg flex items-start justify-between gap-3 text-xs sm:text-sm font-medium ${
              toast.type === "success"
                ? "bg-[#EBF7F2] border-[#BCE8D7] text-[#175B43]"
                : "bg-[#FFF4F4] border-[#F5CACA] text-[#8F2D2D]"
            }`}
          >
            <div className="flex items-start gap-2">
              {toast.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="알림 닫기"
              className="p-0.5 rounded hover:bg-black/5 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Fixed 6-Screen Bottom Tab Bar */}
      <nav
        aria-label="모바일 하단 내비게이션"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#E7E1F2]"
      >
        <div className="grid grid-cols-6 h-full max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
                  active ? "text-[#7C5CFA]" : "text-[#68607A]"
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
