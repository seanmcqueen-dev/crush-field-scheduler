import type { Field, ReservationType } from "@/lib/types";

export const FIELDS: Field[] = [
  { id: "field-1", name: "Championship Field", surface: "Turf" },
  { id: "field-2", name: "North Practice Field", surface: "Grass" },
  { id: "field-3", name: "South Development Field", surface: "Grass" },
];

export const RESERVATION_TYPE_LABELS: Record<ReservationType, string> = {
  practice: "Practice",
  game: "Game",
  tournament: "Tournament",
  blocked: "Blocked / Maintenance",
};

export const RESERVATION_TYPE_STYLES: Record<ReservationType, string> = {
  practice: "var(--type-practice)",
  game: "var(--type-game)",
  tournament: "var(--type-tournament)",
  blocked: "var(--type-blocked)",
};
