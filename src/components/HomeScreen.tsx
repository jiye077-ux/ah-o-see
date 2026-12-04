import { ArrowRight, BookOpen, Coffee, Shuffle, SlidersHorizontal, Sun, Utensils } from "lucide-react";
import type { CategoryType, ChoiceRow, DecisionConditions, ScreenId } from "../types/database";
import { CATEGORIES, MOOD_OPTIONS, getCategorySurface } from "../utils/formatters";
import { ChoiceCard } from "./ChoiceCard";

interface HomeScreenProps {
  choices: ChoiceRow[];
  isLoadingChoices: boolean;
  conditions: DecisionConditions;
  onUpdateConditions: (patch: Partial<DecisionConditions>) => void;
  onNavigate: (screen: ScreenId) => void;
  onSelectCategoryQuick: (category: CategoryType) => void;
  onDecideChoice: (choice: ChoiceRow) => void;
  savingChoiceId: string | null;
  lastSavedChoiceId: string | null;
  historyCount: number;
}

const CATEGORY_ICONS: Record<CategoryType, typeof Utensils> = {
  음식: Utensils,
  여가: Coffee,
  일상: Sun,
  공부: BookOpen,
};

export function HomeScreen({
  choices,
  isLoadingChoices,
  conditions,
  onUpdateConditions,
  onNavigate,
  onSelectCategoryQuick,
  onDecideChoice,
  savingChoiceId,
  lastSavedChoiceId,
  historyCount,
}: HomeScreenProps) {
  // Deduplicate by category + title for clean display
  const uniqueChoices: ChoiceRow[] = [];
  const seen = new Set<string>();
  for (const item of choices) {
    const key = `${item.category}::${item.title}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueChoices.push(item);
    }
  }

  const moodFiltered =
    conditions.selectedMood && conditions.selectedMood !== "전체"
      ? uniqueChoices.filter((c) => c.mood_tags?.includes(conditions.selectedMood))
      : uniqueChoices;

  const homeFeatured = (moodFiltered.length > 0 ? moodFiltered : uniqueChoices).slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#F3EFFB] via-[#FFFFFF] to-[#EBF7F2] border border-[#E7E1F2] p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-[#6745EB]">
              오늘의 선택 스위치 · 등록된 선택지 {uniqueChoices.length}개
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#221C35] leading-tight [text-wrap:balance]">
              고민되는 순간, 지금 내 기분에 맞는 선택으로 가볍게 전환해요
            </h1>
            <p className="text-sm sm:text-base text-[#5C5470] leading-relaxed max-w-xl">
              기분, 예산, 시간, 실내/실외 조건만 고르면 딱 어울리는 3가지를 추천해 드려요.
              결정하기 어렵다면 랜덤 스위치로 한 번에 정해보세요.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate("conditions")}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#7C5CFA] hover:bg-[#6745EB] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0" />
                <span>조건 입력하고 추천받기</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("random")}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#EBF7F2] hover:bg-[#DDF2E9] text-[#1E7255] border border-[#CDECE0] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Shuffle className="w-4 h-4 shrink-0" />
                <span>바로 랜덤 결정</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white/90 border border-[#E7E1F2] p-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-medium text-[#5C5470]">
              <span>지금 내 기분 빠르게 고르기</span>
              <button
                type="button"
                onClick={() => onNavigate("history")}
                className="text-[#6745EB] hover:underline font-semibold tabular-nums cursor-pointer"
              >
                내 기록 {historyCount}건
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {MOOD_OPTIONS.slice(0, 7).map((mood) => {
                const active = conditions.selectedMood === mood;
                return (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => onUpdateConditions({ selectedMood: mood })}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-[#7C5CFA] text-white"
                        : "bg-[#FAF8F5] text-[#4A4260] border border-[#E7E1F2] hover:border-[#C8B9F6]"
                    }`}
                  >
                    {mood === "전체" ? "전체 기분" : mood}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => onNavigate("results")}
              className="w-full min-h-[44px] rounded-xl bg-[#F3EFFB] hover:bg-[#EAE2FA] text-[#583CC7] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>선택한 기분으로 추천 결과 보기</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 4 Categories Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[#221C35]">카테고리별 스위치</h2>
          <button
            type="button"
            onClick={() => onNavigate("categories")}
            className="min-h-[40px] px-2 text-sm font-semibold text-[#6745EB] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>전체 보기</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat];
            const surface = getCategorySurface(cat);
            const count = uniqueChoices.filter((c) => c.category === cat).length;

            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategoryQuick(cat)}
                className={`text-left rounded-2xl border p-4 sm:p-5 transition-all hover:-translate-y-0.5 cursor-pointer ${surface.bg} ${surface.border}`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="w-10 h-10 rounded-xl bg-white/90 border border-black/5 flex items-center justify-center">
                    <Icon className={`w-5 h-5 ${surface.text}`} />
                  </span>
                  <span className={`text-xs font-semibold tabular-nums ${surface.text}`}>
                    {count}개
                  </span>
                </div>
                <div className="text-base font-bold text-[#221C35]">{cat}</div>
                <p className="mt-0.5 text-xs text-[#5C5470] line-clamp-1">{surface.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Featured Picks from Supabase */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#221C35]">
              {conditions.selectedMood === "전체"
                ? "오늘의 실시간 추천 선택지"
                : `'${conditions.selectedMood}' 기분에 어울리는 추천`}
            </h2>
            <p className="text-xs text-[#5C5470] mt-0.5">
              새로운 선택지가 등록되면 실시간으로 반영돼요
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("results")}
            className="min-h-[40px] px-2 text-sm font-semibold text-[#6745EB] hover:underline whitespace-nowrap cursor-pointer"
          >
            맞춤 추천 보기
          </button>
        </div>

        {isLoadingChoices ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-64 rounded-2xl bg-white border border-[#E7E1F2] p-5 animate-pulse space-y-3"
              >
                <div className="h-4 w-24 bg-[#F3EFFB] rounded" />
                <div className="h-6 w-40 bg-[#F3EFFB] rounded" />
                <div className="h-12 w-full bg-[#FAF8F5] rounded" />
              </div>
            ))}
          </div>
        ) : homeFeatured.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E7E1F2] p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[#5C5470]">
              표시할 추천 데이터가 아직 없어요. 조건을 바꿔서 확인해 보세요.
            </p>
            <button
              type="button"
              onClick={() => onUpdateConditions({ selectedMood: "전체" })}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F3EFFB] text-[#583CC7] text-sm font-semibold cursor-pointer"
            >
              전체 기분으로 보기
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {homeFeatured.map((choice, idx) => (
              <ChoiceCard
                key={choice.id}
                choice={choice}
                rankLabel={`추천 ${idx + 1}`}
                onSelect={onDecideChoice}
                isSaving={savingChoiceId === choice.id}
                isSelected={lastSavedChoiceId === choice.id}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
