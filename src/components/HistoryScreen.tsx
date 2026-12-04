import { AlertCircle, RefreshCw, Star } from "lucide-react";
import type { DecisionHistoryRow, ScreenId } from "../types/database";
import {
  formatKoreanDateTime,
  formatMinutes,
  formatPriceKrw,
  getCategorySurface,
} from "../utils/formatters";

interface HistoryScreenProps {
  userId: string | null;
  authError: string | null;
  history: DecisionHistoryRow[];
  isLoading: boolean;
  errorMessage: string | null;
  updatingRecordId: string | null;
  onRetryAuth: () => void;
  onRefreshHistory: () => void;
  onUpdateSatisfaction: (recordId: string, score: number) => void;
  onNavigate: (screen: ScreenId) => void;
}

const SATISFACTION_LABELS: Record<number, string> = {
  1: "아쉬웠어요",
  2: "조금 부족해요",
  3: "무난했어요",
  4: "만족해요",
  5: "최고였어요",
};

export function HistoryScreen({
  userId,
  authError,
  history,
  isLoading,
  errorMessage,
  updatingRecordId,
  onRetryAuth,
  onRefreshHistory,
  onUpdateSatisfaction,
  onNavigate,
}: HistoryScreenProps) {
  const ratedItems = history.filter((item) => typeof item.satisfaction === "number");
  const avgSatisfaction =
    ratedItems.length > 0
      ? (
          ratedItems.reduce((acc, cur) => acc + (cur.satisfaction ?? 0), 0) / ratedItems.length
        ).toFixed(1)
      : "-";
  const randomCount = history.filter((item) => item.decision_type === "random").length;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-white border border-[#E7E1F2] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-[#221C35]">나의 결정 기록</h1>
          <p className="text-sm text-[#5C5470]">
            내가 선택한 활동과 만족도를 한눈에 돌아보고 평가할 수 있어요.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshHistory}
          disabled={!userId || isLoading}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#F3EFFB] border border-[#E7E1F2] text-sm font-semibold text-[#4A4260] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          <span>새로고침</span>
        </button>
      </header>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 tabular-nums">
        <div className="rounded-2xl bg-[#F3EFFB] border border-[#E0D6F5] p-4">
          <div className="text-xs font-medium text-[#5C5470]">총 결정</div>
          <div className="mt-1 text-xl sm:text-2xl font-bold text-[#221C35]">
            {history.length}회
          </div>
        </div>
        <div className="rounded-2xl bg-[#EBF7F2] border border-[#CDECE0] p-4">
          <div className="text-xs font-medium text-[#5C5470]">평균 만족도</div>
          <div className="mt-1 text-xl sm:text-2xl font-bold text-[#1E7255]">
            {avgSatisfaction === "-" ? "-" : `${avgSatisfaction} / 5`}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#E7E1F2] p-4">
          <div className="text-xs font-medium text-[#5C5470]">랜덤 결정</div>
          <div className="mt-1 text-xl sm:text-2xl font-bold text-[#221C35]">
            {randomCount}회
          </div>
        </div>
      </div>

      {!userId && authError && (
        <div className="rounded-2xl bg-[#FFF6EC] border border-[#F3DEC2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 text-sm text-[#7A4B18]">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">익명 로그인 세션을 연결하지 못했어요</p>
              <p className="text-xs leading-relaxed">{authError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryAuth}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#EBD2B0] text-xs font-semibold text-[#7A4B18] whitespace-nowrap shrink-0 cursor-pointer"
          >
            다시 연결하기
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="rounded-2xl bg-[#FFF4F4] border border-[#F5CACA] p-4 flex items-center justify-between gap-3 text-sm text-[#8F2D2D]">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onRefreshHistory}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#F5CACA] text-xs font-semibold cursor-pointer"
          >
            다시 시도
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-white border border-[#E7E1F2] p-5 animate-pulse space-y-3"
            >
              <div className="h-4 w-32 bg-[#F3EFFB] rounded" />
              <div className="h-6 w-48 bg-[#F3EFFB] rounded" />
            </div>
          ))}
        </div>
      ) : history.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E7E1F2] p-10 text-center space-y-4">
          <p className="text-base font-semibold text-[#221C35]">
            아직 저장된 결정 기록이 없어요
          </p>
          <p className="text-sm text-[#5C5470]">
            추천 결과나 랜덤 결정에서 &lsquo;이 선택으로 결정하기&rsquo;를 누르면 이곳에 기록이 쌓여요.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("conditions")}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#7C5CFA] text-white text-sm font-semibold cursor-pointer"
            >
              맞춤 추천 받기
            </button>
            <button
              type="button"
              onClick={() => onNavigate("random")}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#EBF7F2] text-[#1E7255] text-sm font-semibold cursor-pointer"
            >
              랜덤 결정 해보기
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => {
            const surface = getCategorySurface(item.category);
            const isUpdating = updatingRecordId === item.id;
            const currentRating = item.satisfaction ?? 0;

            return (
              <article
                key={item.id}
                className="rounded-2xl bg-white border border-[#E7E1F2] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#5C5470] tabular-nums">
                    <span className={`font-semibold ${surface.text}`}>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.decision_type === "random" ? "랜덤 결정" : "맞춤 추천 선택"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatKoreanDateTime(item.decided_at)}</span>
                  </div>

                  <h2 className="text-lg font-bold text-[#221C35]">{item.selected_title}</h2>

                  <div className="text-xs text-[#68607A] tabular-nums">
                    {item.selected_mood ? `기분 ${item.selected_mood}` : "기분 무관"}
                    <span aria-hidden="true"> · </span>
                    {formatPriceKrw(item.budget_limit_krw)}
                    <span aria-hidden="true"> · </span>
                    {formatMinutes(item.available_minutes)}
                    {item.environment && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{item.environment}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Satisfaction Rating Controls */}
                <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
                  <span className="text-xs font-medium text-[#5C5470]">
                    {currentRating > 0
                      ? `만족도 ${currentRating}점 · ${SATISFACTION_LABELS[currentRating]}`
                      : "만족도를 남겨주세요"}
                  </span>
                  <div className="flex items-center gap-1" role="group" aria-label="만족도 선택">
                    {[1, 2, 3, 4, 5].map((score) => {
                      const filled = score <= currentRating;
                      return (
                        <button
                          key={score}
                          type="button"
                          disabled={isUpdating}
                          onClick={() => onUpdateSatisfaction(item.id, score)}
                          aria-label={`${score}점`}
                          className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${
                            filled
                              ? "bg-[#F3EFFB] text-[#7C5CFA]"
                              : "bg-[#FAF8F5] text-[#B8B1C7] hover:text-[#7C5CFA]"
                          }`}
                        >
                          <Star
                            className="w-4 h-4"
                            fill={filled ? "currentColor" : "none"}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
