import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Clock, Coins, MapPin, RefreshCw, Shuffle } from "lucide-react";
import type { ChoiceRow, DecisionConditions, ScreenId } from "../types/database";
import { formatMinutes, formatPriceKrw, getCategorySurface } from "../utils/formatters";

interface RandomScreenProps {
  allChoices: ChoiceRow[];
  conditions: DecisionConditions;
  onDecideRandom: (choice: ChoiceRow) => void;
  isSaving: boolean;
  lastSavedChoiceId: string | null;
  onNavigate: (screen: ScreenId) => void;
}

export function RandomScreen({
  allChoices,
  conditions,
  onDecideRandom,
  isSaving,
  lastSavedChoiceId,
  onNavigate,
}: RandomScreenProps) {
  const [useFilteredPool, setUseFilteredPool] = useState(true);
  const [isShuffling, setIsShuffling] = useState(false);
  const [currentPick, setCurrentPick] = useState<ChoiceRow | null>(null);
  const [shuffleTick, setShuffleTick] = useState(0);
  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const uniqueChoices = useMemo(() => {
    const seen = new Set<string>();
    const list: ChoiceRow[] = [];
    for (const c of allChoices) {
      const key = `${c.category}::${c.title}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(c);
      }
    }
    return list;
  }, [allChoices]);

  const filteredPool = useMemo(() => {
    return uniqueChoices.filter((c) => {
      if (conditions.category !== "전체" && c.category !== conditions.category) return false;
      if (conditions.budgetLimitKrw >= 0 && c.price_krw > conditions.budgetLimitKrw) return false;
      if (conditions.availableMinutes > 0 && c.estimated_minutes > conditions.availableMinutes)
        return false;
      if (conditions.environment !== "무관" && c.environment !== conditions.environment)
        return false;
      if (
        conditions.selectedMood &&
        conditions.selectedMood !== "전체" &&
        !(c.mood_tags ?? []).includes(conditions.selectedMood)
      ) {
        return false;
      }
      return true;
    });
  }, [uniqueChoices, conditions]);

  const activePool =
    useFilteredPool && filteredPool.length > 0 ? filteredPool : uniqueChoices;

  useEffect(() => {
    if (!currentPick && activePool.length > 0) {
      const randomIndex = Math.floor(Math.random() * activePool.length);
      setCurrentPick(activePool[randomIndex]);
    }
  }, [activePool, currentPick]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const startShuffle = () => {
    if (activePool.length === 0 || isShuffling) return;

    if (intervalRef.current) window.clearInterval(intervalRef.current);
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);

    setIsShuffling(true);

    intervalRef.current = window.setInterval(() => {
      const idx = Math.floor(Math.random() * activePool.length);
      setCurrentPick(activePool[idx]);
      setShuffleTick((t) => t + 1);
    }, 90);

    timeoutRef.current = window.setTimeout(() => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      const finalIndex = Math.floor(Math.random() * activePool.length);
      setCurrentPick(activePool[finalIndex]);
      setShuffleTick((t) => t + 1);
      setIsShuffling(false);
    }, 950);
  };

  const surface = getCategorySurface(currentPick?.category ?? "");
  const isSaved = Boolean(currentPick && lastSavedChoiceId === currentPick.id);

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-[#EBF7F2] via-white to-[#F3EFFB] border border-[#E7E1F2] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-[#221C35]">랜덤 결정 스위치</h1>
          <p className="text-sm text-[#5C5470]">
            후보 중 하나를 무작위로 골라드려요. 마음에 들면 바로 결정해 보세요.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#E7E1F2] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setUseFilteredPool(true)}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap tabular-nums cursor-pointer ${
              useFilteredPool
                ? "bg-[#7C5CFA] text-white"
                : "text-[#5C5470] hover:text-[#221C35]"
            }`}
          >
            조건 후보 ({filteredPool.length})
          </button>
          <button
            type="button"
            onClick={() => setUseFilteredPool(false)}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap tabular-nums cursor-pointer ${
              !useFilteredPool
                ? "bg-[#7C5CFA] text-white"
                : "text-[#5C5470] hover:text-[#221C35]"
            }`}
          >
            전체 후보 ({uniqueChoices.length})
          </button>
        </div>
      </header>

      {useFilteredPool && filteredPool.length === 0 && uniqueChoices.length > 0 && (
        <div className="rounded-2xl bg-[#F3EFFB] border border-[#E0D6F5] px-5 py-3.5 text-sm text-[#4A3B8F]">
          현재 조건과 일치하는 후보가 없어 전체 선택지 {uniqueChoices.length}개 중에서 랜덤으로 추천합니다.
        </div>
      )}

      {activePool.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E7E1F2] p-10 text-center space-y-3">
          <p className="text-base font-semibold text-[#221C35]">
            불러온 선택지가 아직 없어요.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#7C5CFA] text-white text-sm font-semibold cursor-pointer"
          >
            홈으로 돌아가기
          </button>
        </div>
      ) : (
        <div className="max-w-xl mx-auto space-y-5">
          <div className="rounded-3xl bg-white border border-[#E7E1F2] p-6 sm:p-8 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between text-xs font-semibold text-[#5C5470] mb-4">
              <span className="tabular-nums">후보 {activePool.length}개 중 랜덤 선택</span>
              <span>{isShuffling ? "선택지 섞는 중..." : "오늘의 랜덤 결과"}</span>
            </div>

            <AnimatePresence mode="wait">
              {currentPick && (
                <motion.div
                  key={`${currentPick.id}-${shuffleTick}`}
                  initial={{ opacity: 0.45, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0.45, y: -12, scale: 0.98 }}
                  transition={{ duration: isShuffling ? 0.08 : 0.22 }}
                  className="space-y-4"
                >
                  <div className="text-xs font-semibold text-[#6E6488]">
                    <span className={surface.text}>{currentPick.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{currentPick.environment}</span>
                    {currentPick.mood_tags?.length > 0 && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{currentPick.mood_tags.slice(0, 2).join(" · ")}</span>
                      </>
                    )}
                  </div>

                  <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#221C35]">
                      {currentPick.title}
                    </h2>
                    <p className="mt-2 text-sm sm:text-base text-[#5C5470] leading-relaxed">
                      {currentPick.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-xs text-[#3C3454] tabular-nums">
                    <div className="flex items-center gap-1.5 bg-[#FAF8F5] rounded-xl px-3 py-2.5">
                      <Coins className="w-4 h-4 text-[#7C5CFA] shrink-0" />
                      <span className="font-medium truncate">
                        {formatPriceKrw(currentPick.price_krw)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-[#FAF8F5] rounded-xl px-3 py-2.5">
                      <Clock className="w-4 h-4 text-[#2EB88A] shrink-0" />
                      <span className="font-medium truncate">
                        {formatMinutes(currentPick.estimated_minutes)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-[#FAF8F5] rounded-xl px-3 py-2.5">
                      <MapPin className="w-4 h-4 text-[#68607A] shrink-0" />
                      <span className="font-medium truncate">{currentPick.environment}</span>
                    </div>
                  </div>

                  <div
                    className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm leading-relaxed ${surface.bg} ${surface.border} ${surface.text}`}
                  >
                    <span className="font-semibold">추천 이유: </span>
                    <span>{currentPick.recommendation_reason}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={startShuffle}
                disabled={isShuffling}
                className="min-h-[48px] px-4 py-3 rounded-xl bg-[#FAF8F5] hover:bg-[#F3EFFB] border border-[#E7E1F2] text-[#221C35] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                {isShuffling ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-[#7C5CFA]" />
                ) : (
                  <Shuffle className="w-4 h-4 text-[#7C5CFA]" />
                )}
                <span>{isShuffling ? "셔플 중..." : "다시 뽑기"}</span>
              </button>

              <button
                type="button"
                onClick={() => currentPick && onDecideRandom(currentPick)}
                disabled={!currentPick || isShuffling || isSaving}
                className={`min-h-[48px] px-4 py-3 rounded-xl text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60 transition-colors ${
                  isSaved ? "bg-[#2EB88A]" : "bg-[#7C5CFA] hover:bg-[#6745EB]"
                }`}
              >
                {isSaved && <Check className="w-4 h-4" />}
                <span>
                  {isSaving
                    ? "기록 저장 중..."
                    : isSaved
                    ? "랜덤 결정 저장 완료"
                    : "이 선택으로 결정하기"}
                </span>
              </button>
            </div>
          </div>

          {isSaved && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => onNavigate("history")}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#EBF7F2] text-[#1E7255] text-sm font-semibold cursor-pointer"
              >
                나의 기록에서 확인 및 만족도 남기기
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
