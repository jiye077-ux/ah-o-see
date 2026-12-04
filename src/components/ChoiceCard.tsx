import { Check, Clock, Coins, MapPin } from "lucide-react";
import type { ChoiceRow } from "../types/database";
import { formatMinutes, formatPriceKrw, getCategorySurface } from "../utils/formatters";

interface ChoiceCardProps {
  choice: ChoiceRow;
  rankLabel?: string;
  onSelect: (choice: ChoiceRow) => void;
  isSaving?: boolean;
  isSelected?: boolean;
}

export function ChoiceCard({
  choice,
  rankLabel,
  onSelect,
  isSaving = false,
  isSelected = false,
}: ChoiceCardProps) {
  const surface = getCategorySurface(choice.category);

  return (
    <article
      className={`rounded-2xl border transition-colors bg-white p-5 flex flex-col justify-between gap-4 ${
        isSelected
          ? "border-[#7C5CFA] ring-2 ring-[#7C5CFA]/20"
          : "border-[#E7E1F2] hover:border-[#C8B9F6]"
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#5C5470]">
          <span className="truncate">
            {rankLabel ? `${rankLabel} · ` : ""}
            <span className={surface.text}>{choice.category}</span>
            <span aria-hidden="true"> · </span>
            <span>{choice.environment}</span>
          </span>
          {choice.mood_tags && choice.mood_tags.length > 0 && (
            <span className="text-[#6E6488] truncate max-w-[160px]">
              {choice.mood_tags.slice(0, 2).join(" · ")}
            </span>
          )}
        </div>

        <div>
          <h3 className="text-lg font-bold text-[#221C35] leading-snug">{choice.title}</h3>
          <p className="mt-1 text-sm text-[#5C5470] leading-relaxed">{choice.description}</p>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1 text-xs text-[#3C3454] tabular-nums">
          <div className="flex items-center gap-1.5 bg-[#FAF8F5] rounded-xl px-2.5 py-2">
            <Coins className="w-3.5 h-3.5 text-[#7C5CFA] shrink-0" />
            <span className="truncate font-medium">{formatPriceKrw(choice.price_krw)}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#FAF8F5] rounded-xl px-2.5 py-2">
            <Clock className="w-3.5 h-3.5 text-[#2EB88A] shrink-0" />
            <span className="truncate font-medium">
              {formatMinutes(choice.estimated_minutes)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#FAF8F5] rounded-xl px-2.5 py-2">
            <MapPin className="w-3.5 h-3.5 text-[#68607A] shrink-0" />
            <span className="truncate font-medium">{choice.environment}</span>
          </div>
        </div>

        <div className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${surface.bg} ${surface.border} ${surface.text}`}>
          <span className="font-semibold">추천 이유: </span>
          <span>{choice.recommendation_reason}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSelect(choice)}
        disabled={isSaving}
        className={`w-full min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-semibold transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60 ${
          isSelected
            ? "bg-[#2EB88A] text-white"
            : "bg-[#7C5CFA] hover:bg-[#6745EB] active:scale-[0.99] text-white"
        }`}
      >
        {isSelected && <Check className="w-4 h-4 shrink-0" />}
        <span>
          {isSaving
            ? "기록 저장 중..."
            : isSelected
            ? "오늘의 선택으로 저장됨"
            : "이 선택으로 결정하기"}
        </span>
      </button>
    </article>
  );
}
