import { AlertCircle, ArrowRight, RefreshCw, Shuffle, SlidersHorizontal } from "lucide-react";
import type {
  ChoiceRow,
  DecisionConditions,
  RecommendationResult,
  ScreenId,
} from "../types/database";
import { formatMinutes, formatPriceKrw } from "../utils/formatters";
import { ChoiceCard } from "./ChoiceCard";

interface ResultsScreenProps {
  conditions: DecisionConditions;
  result: RecommendationResult;
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  onNavigate: (screen: ScreenId) => void;
  onResetConditionsAndRetry: () => void;
  onDecideChoice: (choice: ChoiceRow) => void;
  savingChoiceId: string | null;
  lastSavedChoiceId: string | null;
}

export function ResultsScreen({
  conditions,
  result,
  isLoading,
  errorMessage,
  onRetry,
  onNavigate,
  onResetConditionsAndRetry,
  onDecideChoice,
  savingChoiceId,
  lastSavedChoiceId,
}: ResultsScreenProps) {
  const displayItems = result.hasExactMatches ? result.matches : result.alternatives;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-white border border-[#E7E1F2] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold text-[#221C35]">맞춤 추천 결과</h1>
          <p className="text-xs sm:text-sm text-[#5C5470] tabular-nums">
            조건: {conditions.category} ·{" "}
            {conditions.selectedMood === "전체" ? "기분 무관" : conditions.selectedMood} ·{" "}
            {formatPriceKrw(conditions.budgetLimitKrw)} ·{" "}
            {formatMinutes(conditions.availableMinutes)} · {conditions.environment}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("conditions")}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#F3EFFB] text-[#4A4260] border border-[#E7E1F2] text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>조건 수정</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("random")}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EBF7F2] hover:bg-[#DDF2E9] text-[#1E7255] border border-[#CDECE0] text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="w-4 h-4 shrink-0" />
            <span>랜덤 결정</span>
          </button>
        </div>
      </header>

      {errorMessage && (
        <div className="rounded-2xl bg-[#FFF4F4] border border-[#F5CACA] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-[#8F2D2D]">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#F5CACA] text-xs font-semibold text-[#8F2D2D] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>다시 조회하기</span>
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-72 rounded-2xl bg-white border border-[#E7E1F2] p-5 animate-pulse space-y-3"
            >
              <div className="h-4 w-24 bg-[#F3EFFB] rounded" />
              <div className="h-6 w-40 bg-[#F3EFFB] rounded" />
              <div className="h-16 w-full bg-[#FAF8F5] rounded" />
              <div className="h-10 w-full bg-[#F3EFFB] rounded-xl mt-auto" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {!result.hasExactMatches && (
            <div className="rounded-2xl bg-[#F3EFFB] border border-[#E0D6F5] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[#3D2C8D]">
                  선택한 조건에 딱 맞는 추천이 아직 없어요
                </h2>
                <p className="text-sm text-[#5C5470]">
                  조건을 조금 넓혀 가장 비슷한 대체 선택지를 준비했어요. 아래에서 고르거나 조건을 다시 설정해 보세요.
                </p>
              </div>
              <button
                type="button"
                onClick={onResetConditionsAndRetry}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#D8CCF5] text-xs font-semibold text-[#583CC7] whitespace-nowrap shrink-0 cursor-pointer"
              >
                조건 초기화 후 보기
              </button>
            </div>
          )}

          {displayItems.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E7E1F2] p-10 text-center space-y-4">
              <p className="text-base font-semibold text-[#221C35]">
                표시할 추천 결과가 없습니다.
              </p>
              <p className="text-sm text-[#5C5470]">
                조건을 변경하거나 전체 카테고리에서 직접 선택지를 찾아보세요.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={onResetConditionsAndRetry}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#7C5CFA] text-white text-sm font-semibold cursor-pointer"
                >
                  전체 추천 보기
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("categories")}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#FAF8F5] border border-[#E7E1F2] text-[#4A4260] text-sm font-semibold cursor-pointer"
                >
                  카테고리로 이동
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#5C5470] tabular-nums">
                  {result.hasExactMatches
                    ? `최적의 추천 ${displayItems.length}가지`
                    : `대체 추천 선택지 ${displayItems.length}가지`}
                </h2>
                {lastSavedChoiceId && (
                  <button
                    type="button"
                    onClick={() => onNavigate("history")}
                    className="min-h-[40px] px-3 rounded-xl bg-[#EBF7F2] text-[#1E7255] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>나의 기록에서 만족도 남기기</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {displayItems.slice(0, 3).map((choice, idx) => (
                  <ChoiceCard
                    key={choice.id}
                    choice={choice}
                    rankLabel={result.hasExactMatches ? `추천 ${idx + 1}` : `대체 ${idx + 1}`}
                    onSelect={onDecideChoice}
                    isSaving={savingChoiceId === choice.id}
                    isSelected={lastSavedChoiceId === choice.id}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
