import { RotateCcw, Shuffle, Sparkles } from "lucide-react";
import type { DecisionConditions } from "../types/database";
import {
  BUDGET_OPTIONS,
  CATEGORIES,
  ENVIRONMENT_OPTIONS,
  MOOD_OPTIONS,
  TIME_OPTIONS,
} from "../utils/formatters";

interface ConditionsScreenProps {
  conditions: DecisionConditions;
  onUpdateConditions: (patch: Partial<DecisionConditions>) => void;
  onResetConditions: () => void;
  onSubmitRecommend: () => void;
  onSubmitRandom: () => void;
}

export function ConditionsScreen({
  conditions,
  onUpdateConditions,
  onResetConditions,
  onSubmitRecommend,
  onSubmitRandom,
}: ConditionsScreenProps) {
  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-[#F3EFFB] via-white to-[#EBF7F2] border border-[#E7E1F2] p-5 sm:p-6 flex items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-[#221C35]">조건 입력</h1>
          <p className="text-sm text-[#5C5470]">
            지금 상황에 맞는 조건을 고르면 가장 잘 어울리는 선택지 3가지를 찾아드려요.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetConditions}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#E7E1F2] hover:border-[#C8B9F6] text-xs font-semibold text-[#5C5470] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>초기화</span>
        </button>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* 1. Category */}
        <section className="rounded-2xl bg-white border border-[#E7E1F2] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#221C35]">1. 어떤 종류의 선택인가요?</h2>
          <div className="flex flex-wrap gap-2">
            {(["전체", ...CATEGORIES] as const).map((cat) => {
              const active = conditions.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onUpdateConditions({ category: cat })}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-[#7C5CFA] text-white"
                      : "bg-[#FAF8F5] text-[#4A4260] border border-[#E7E1F2] hover:border-[#C8B9F6]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Environment */}
        <section className="rounded-2xl bg-white border border-[#E7E1F2] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#221C35]">2. 실내 / 실외 환경</h2>
          <div className="grid grid-cols-3 gap-2">
            {ENVIRONMENT_OPTIONS.map((env) => {
              const active = conditions.environment === env;
              return (
                <button
                  key={env}
                  type="button"
                  onClick={() => onUpdateConditions({ environment: env })}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-[#2EB88A] text-white"
                      : "bg-[#FAF8F5] text-[#4A4260] border border-[#E7E1F2] hover:border-[#A9E0CD]"
                  }`}
                >
                  {env === "무관" ? "상관없음" : env}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Mood */}
        <section className="rounded-2xl bg-white border border-[#E7E1F2] p-5 space-y-3 lg:col-span-2">
          <h2 className="text-sm font-bold text-[#221C35]">3. 지금 기분은 어떤가요?</h2>
          <div className="flex flex-wrap gap-2">
            {MOOD_OPTIONS.map((mood) => {
              const active = conditions.selectedMood === mood;
              return (
                <button
                  key={mood}
                  type="button"
                  onClick={() => onUpdateConditions({ selectedMood: mood })}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-[#7C5CFA] text-white"
                      : "bg-[#FAF8F5] text-[#4A4260] border border-[#E7E1F2] hover:border-[#C8B9F6]"
                  }`}
                >
                  {mood === "전체" ? "상관없음" : mood}
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Budget */}
        <section className="rounded-2xl bg-white border border-[#E7E1F2] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#221C35]">4. 예상 예산 한도</h2>
          <div className="flex flex-wrap gap-2">
            {BUDGET_OPTIONS.map((opt) => {
              const active = conditions.budgetLimitKrw === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateConditions({ budgetLimitKrw: opt.value })}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                    active
                      ? "bg-[#7C5CFA] text-white"
                      : "bg-[#FAF8F5] text-[#4A4260] border border-[#E7E1F2] hover:border-[#C8B9F6]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 5. Time */}
        <section className="rounded-2xl bg-white border border-[#E7E1F2] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#221C35]">5. 사용할 수 있는 시간</h2>
          <div className="flex flex-wrap gap-2">
            {TIME_OPTIONS.map((opt) => {
              const active = conditions.availableMinutes === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateConditions({ availableMinutes: opt.value })}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                    active
                      ? "bg-[#2EB88A] text-white"
                      : "bg-[#FAF8F5] text-[#4A4260] border border-[#E7E1F2] hover:border-[#A9E0CD]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Primary Actions */}
      <div className="rounded-2xl bg-[#F3EFFB] border border-[#E0D6F5] p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="text-xs sm:text-sm text-[#4A3B8F] font-medium tabular-nums">
          선택 조건: {conditions.category} ·{" "}
          {conditions.selectedMood === "전체" ? "기분 무관" : conditions.selectedMood} ·{" "}
          {conditions.budgetLimitKrw < 0
            ? "예산 무관"
            : conditions.budgetLimitKrw === 0
            ? "무료"
            : `${conditions.budgetLimitKrw.toLocaleString("ko-KR")}원 이하`}{" "}
          · {conditions.availableMinutes < 0 ? "시간 무관" : `${conditions.availableMinutes}분 이내`} ·{" "}
          {conditions.environment}
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onSubmitRandom}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white hover:bg-[#EBF7F2] text-[#1E7255] border border-[#CDECE0] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="w-4 h-4 shrink-0" />
            <span>조건대로 랜덤 뽑기</span>
          </button>
          <button
            type="button"
            onClick={onSubmitRecommend}
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#7C5CFA] hover:bg-[#6745EB] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>맞춤 추천 받기</span>
          </button>
        </div>
      </div>
    </div>
  );
}
