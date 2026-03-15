export type BookingTypeCode = "practice" | "game";

export type ReservationStatus = "pending" | "approved" | "denied" | "cancelled";

export type PaymentStatus = "not_required" | "pending" | "paid";

export type PaymentMethod = "venmo";

export type Team = {
  id: string;
  name: string;
  organization: string | null;
  isCrushTeam: boolean;
};

export type Field = {
  id: string;
  name: string;
  location: string;
  priorityRank: number;
  isActive: boolean;
};

export type BookingType = {
  id: string;
  code: BookingTypeCode;
  playDurationMinutes: number;
  bufferAfterMinutes: number;
  totalHoldMinutes: number;
  priceCents: number;
  isExternalAllowed: boolean;
  isActive: boolean;
};

export type Reservation = {
  id: string;
  teamId: string | null;
  fieldId: string;
  bookingTypeId: string;
  bookingTypeCode: BookingTypeCode;
  requestedByUserId: string;
  approvedByUserId: string | null;
  status: ReservationStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  notes: string;
  startAt: string;
  playEndAt: string;
  endAt: string;
  date: string;
  startTime: string;
  playEndTime: string;
  endTime: string;
  createdAt: string;
};

export type ReservationInput = {
  teamId: string | null;
  fieldId: string;
  bookingTypeCode: BookingTypeCode;
  status: ReservationStatus;
  date: string;
  startTime: string;
  notes: string;
};

export type ReservationConflict = {
  conflictingReservationId?: string;
  message: string;
};
