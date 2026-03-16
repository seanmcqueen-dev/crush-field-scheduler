import type { BookingTypeCode } from "@/lib/types";

export const BOOKING_TYPE_LABELS: Record<BookingTypeCode, string> = {
  practice: "Practice",
  game: "Game",
};

export const BOOKING_TYPE_STYLES: Record<BookingTypeCode, string> = {
  practice: "var(--type-practice)",
  game: "var(--type-game)",
};
