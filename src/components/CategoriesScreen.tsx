import { SlidersHorizontal } from "lucide-react";
import type { CategoryType, ChoiceRow } from "../types/database";
import { CATEGORIES, getCategorySurface } from "../utils/formatters";
import { ChoiceCard } from "./ChoiceCard";

interface CategoriesScreenProps {
  choices: ChoiceRow[];
  isLoading: boolean;
  selectedCategory: CategoryType | "전체";
  onChangeCategory: (category: CategoryType | "전체") => void;
  onApplyCategoryToConditions: (category: CategoryType | "전체") => void;
  onDecideChoice: (choice: ChoiceRow) => void;
  savingChoiceId: string | null;
  lastSavedChoiceId: string | null;
}

export function CategoriesScreen({
  choices,
  isLoading,
  selectedCategory,
  onChangeCategory,
  onApplyCategoryToConditions,
  onDecideChoice,
  savingChoiceId,
  lastSavedChoiceId,
}: CategoriesScreenProps) {
  const uniqueChoices: ChoiceRow[] = [];
  const seen = new Set<string>();
  for (const item of choices) {
    const key = `${item.category}::${item.title}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueChoices.push(item);
    }
  }

  const filtered =
    selectedCategory === "전체"
      ? uniqueChoices
      : uniqueChoices.filter((item) => item.category === selectedCategory);

  const surface = getCategorySurface(selectedCategory);

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-white border border-[#E7E1F2] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-[#221C35]">카테고리 탐색</h1>
          <p className="text-sm text-[#5C5470]">
            음식, 여가, 일상, 공부 카테고리의 선택지를 실시간으로 살펴보세요.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onApplyCategoryToConditions(selectedCategory)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F3EFFB] hover:bg-[#EAE2FA] text-[#583CC7] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span>이 카테고리로 조건 맞추기</span>
        </button>
      </header>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="카테고리 필터"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {(["전체", ...CATEGORIES] as const).map((cat) => {
          const active = selectedCategory === cat;
          const count =
            cat === "전체"
              ? uniqueChoices.length
              : uniqueChoices.filter((c) => c.category === cat).length;

          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeCategory(cat)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                active
                  ? "bg-[#7C5CFA] text-white"
                  : "bg-white text-[#4A4260] border border-[#E7E1F2] hover:border-[#C8B9F6]"
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Category Banner */}
      {selectedCategory !== "전체" && (
        <div className={`rounded-2xl border px-5 py-3.5 text-sm ${surface.bg} ${surface.border} ${surface.text}`}>
          <span className="font-bold">{selectedCategory}</span>
          <span aria-hidden="true"> · </span>
          <span>{surface.subtitle}</span>
        </div>
      )}

      {/* Choice Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-60 rounded-2xl bg-white border border-[#E7E1F2] p-5 animate-pulse space-y-3"
            >
              <div className="h-4 w-24 bg-[#F3EFFB] rounded" />
              <div className="h-6 w-36 bg-[#F3EFFB] rounded" />
              <div className="h-14 w-full bg-[#FAF8F5] rounded" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E7E1F2] p-10 text-center space-y-3">
          <p className="text-base font-semibold text-[#221C35]">
            선택한 카테고리에 등록된 선택지가 아직 없어요
          </p>
          <p className="text-sm text-[#5C5470]">
            다른 카테고리를 선택하거나 전체 카테고리를 확인해 보세요.
          </p>
          <button
            type="button"
            onClick={() => onChangeCategory("전체")}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#7C5CFA] text-white text-sm font-semibold cursor-pointer"
          >
            전체 카테고리 보기
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((choice) => (
            <ChoiceCard
              key={choice.id}
              choice={choice}
              onSelect={onDecideChoice}
              isSaving={savingChoiceId === choice.id}
              isSelected={lastSavedChoiceId === choice.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
