export type ReservationType = "practice" | "game" | "tournament" | "blocked";

export type ReservationStatus = "pending" | "approved";

export type Team = {
  id: string;
  name: string;
  color: string;
};

export type Field = {
  id: string;
  name: string;
  surface: string;
};

export type Reservation = {
  id: string;
  title: string;
  teamId: string | null;
  fieldId: string;
  reservationType: ReservationType;
  status: ReservationStatus;
  date: string;
  startTime: string;
  endTime: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type ReservationInput = Omit<
  Reservation,
  "id" | "createdAt" | "updatedAt"
>;

export type ReservationConflict = {
  conflictingReservationId: string;
  message: string;
};
