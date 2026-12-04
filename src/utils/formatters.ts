import type { CategoryType } from "../types/database";

export const CATEGORIES: CategoryType[] = ["음식", "여가", "일상", "공부"];

export const MOOD_OPTIONS = [
  "전체",
  "피곤함",
  "기분 좋음",
  "여유로움",
  "심심함",
  "우울함",
  "집중하고 싶음",
  "답답함",
  "불안함",
  "든든함",
  "가벼움",
] as const;

export const BUDGET_OPTIONS = [
  { label: "예산 무관", value: -1 },
  { label: "무료 (0원)", value: 0 },
  { label: "10,000원 이하", value: 10000 },
  { label: "15,000원 이하", value: 15000 },
  { label: "30,000원 이하", value: 30000 },
] as const;

export const TIME_OPTIONS = [
  { label: "시간 무관", value: -1 },
  { label: "20분 이내", value: 20 },
  { label: "30분 이내", value: 30 },
  { label: "60분 이내", value: 60 },
  { label: "120분 이내", value: 120 },
] as const;

export const ENVIRONMENT_OPTIONS = ["무관", "실내", "실외"] as const;

export function formatPriceKrw(price: number | null | undefined): string {
  if (price === null || price === undefined || price < 0) return "예산 무관";
  if (price === 0) return "무료";
  return `${price.toLocaleString("ko-KR")}원`;
}

export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || minutes <= 0) return "시간 무관";
  if (minutes >= 60) {
    const hrs = Math.floor(minutes / 60);
    const rem = minutes % 60;
    return rem > 0 ? `${hrs}시간 ${rem}분` : `${hrs}시간`;
  }
  return `${minutes}분`;
}

export function formatKoreanDateTime(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat("ko-KR", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return iso;
  }
}

export function getCategorySurface(category: string): {
  bg: string;
  border: string;
  text: string;
  subtitle: string;
} {
  switch (category) {
    case "음식":
      return {
        bg: "bg-[#FFF7EE]",
        border: "border-[#F3E2CE]",
        text: "text-[#8A5321]",
        subtitle: "오늘 기분에 어울리는 한 끼",
      };
    case "여가":
      return {
        bg: "bg-[#EBF7F2]",
        border: "border-[#CDECE0]",
        text: "text-[#1E7255]",
        subtitle: "가볍게 기분을 환기하는 시간",
      };
    case "일상":
      return {
        bg: "bg-[#F3EFFB]",
        border: "border-[#E0D6F5]",
        text: "text-[#583CC7]",
        subtitle: "작지만 확실한 루틴 전환",
      };
    case "공부":
      return {
        bg: "bg-[#F5F7FA]",
        border: "border-[#DFDFE9]",
        text: "text-[#3B4263]",
        subtitle: "부담 없이 시작하는 집중 한 조각",
      };
    default:
      return {
        bg: "bg-white",
        border: "border-[#E7E1F2]",
        text: "text-[#221C35]",
        subtitle: "오늘의 전환 선택지",
      };
  }
}
