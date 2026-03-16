import {
  BookingStatus as PrismaBookingStatus,
  PaymentMethod as PrismaPaymentMethod,
  PaymentStatus as PrismaPaymentStatus,
  Prisma,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { localDateTimeToUtc, toLocalDateTimeParts, toMinutes } from "@/lib/utils";
import type {
  BookingType,
  BookingTypeCode,
  Field,
  Reservation,
  ReservationConflict,
  ReservationInput,
  ReservationStatus,
  Team,
} from "@/lib/types";

type BookingRecord = Prisma.BookingGetPayload<{
  include: {
    bookingType: true;
  };
}>;

const STATUS_TO_PRISMA: Record<ReservationStatus, PrismaBookingStatus> = {
  pending: PrismaBookingStatus.PENDING,
  approved: PrismaBookingStatus.APPROVED,
  denied: PrismaBookingStatus.DENIED,
  cancelled: PrismaBookingStatus.CANCELLED,
};

const STATUS_FROM_PRISMA: Record<PrismaBookingStatus, ReservationStatus> = {
  PENDING: "pending",
  APPROVED: "approved",
  DENIED: "denied",
  CANCELLED: "cancelled",
};

const PAYMENT_STATUS_FROM_PRISMA: Record<PrismaPaymentStatus, Reservation["paymentStatus"]> = {
  NOT_REQUIRED: "not_required",
  PENDING: "pending",
  PAID: "paid",
};

const PAYMENT_METHOD_FROM_PRISMA: Record<PrismaPaymentMethod, Reservation["paymentMethod"]> = {
  VENMO: "venmo",
};

function mapBooking(record: BookingRecord): Reservation {
  const startAt = record.startAt.toISOString();
  const playEndAt = record.playEndAt.toISOString();
  const endAt = record.endAt.toISOString();
  const { date, time: startTime } = toLocalDateTimeParts(startAt);
  const { time: playEndTime } = toLocalDateTimeParts(playEndAt);
  const { time: endTime } = toLocalDateTimeParts(endAt);

  return {
    id: record.id,
    teamId: record.teamId,
    fieldId: record.fieldId,
    bookingTypeId: record.bookingTypeId,
    bookingTypeCode: record.bookingType.code as BookingTypeCode,
    requestedByUserId: record.requestedByUserId,
    approvedByUserId: record.approvedByUserId,
    status: STATUS_FROM_PRISMA[record.status],
    paymentStatus: PAYMENT_STATUS_FROM_PRISMA[record.paymentStatus],
    paymentMethod: record.paymentMethod
      ? PAYMENT_METHOD_FROM_PRISMA[record.paymentMethod]
      : null,
    notes: record.notes ?? "",
    startAt,
    playEndAt,
    endAt,
    approvedAt: record.approvedAt ? record.approvedAt.toISOString() : null,
    date,
    startTime,
    playEndTime,
    endTime,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function mapConflict(error: unknown): ReservationConflict | null {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2004" &&
    String(error.message).includes("bookings_no_overlap_approved")
  ) {
    return {
      message: "Approved booking overlaps an existing approved booking on the same field.",
    };
  }

  return null;
}

async function getDefaultRequesterUserId() {
  const user =
    (await prisma.user.findFirst({
      where: { role: "ADMIN" },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    })) ??
    (await prisma.user.findFirst({
      orderBy: { createdAt: "asc" },
      select: { id: true },
    }));

  if (!user) {
    throw new Error("No users found. Run `npm run db:seed` before creating bookings.");
  }

  return user.id;
}

async function getBookingTypeByCode(code: BookingTypeCode) {
  const bookingType = await prisma.bookingType.findUnique({
    where: { code },
  });

  if (!bookingType || !bookingType.isActive) {
    throw new Error(`Booking type "${code}" is not available.`);
  }

  return bookingType;
}

async function resolvePaymentStatus(teamId: string | null) {
  if (!teamId) {
    return PrismaPaymentStatus.NOT_REQUIRED;
  }

  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { isCrushTeam: true },
  });

  if (!team) {
    throw new Error("Team not found.");
  }

  return team.isCrushTeam ? PrismaPaymentStatus.NOT_REQUIRED : PrismaPaymentStatus.PENDING;
}

async function ensureNoApprovedOverlap(
  fieldId: string,
  startAt: Date,
  endAt: Date,
  excludeId?: string,
) {
  const conflict = await prisma.booking.findFirst({
    where: {
      fieldId,
      status: PrismaBookingStatus.APPROVED,
      startAt: { lt: endAt },
      endAt: { gt: startAt },
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: { id: true },
  });

  if (conflict) {
    throw new Error("Approved booking overlaps an existing approved booking on the same field.");
  }
}

function validateReservation(payload: ReservationInput) {
  if (!payload.fieldId.trim()) {
    throw new Error("Field is required.");
  }

  if (!payload.bookingTypeCode.trim()) {
    throw new Error("Booking type is required.");
  }

  if (!payload.date.trim()) {
    throw new Error("Date is required.");
  }

  if (!payload.startTime.trim()) {
    throw new Error("Start time is required.");
  }

  if (toMinutes(payload.startTime) % 30 !== 0) {
    throw new Error("Start time must align to a 30-minute boundary.");
  }
}

async function buildBookingWriteInput(payload: ReservationInput) {
  validateReservation(payload);

  const [bookingType, requestedByUserId, paymentStatus] = await Promise.all([
    getBookingTypeByCode(payload.bookingTypeCode),
    getDefaultRequesterUserId(),
    resolvePaymentStatus(payload.teamId),
  ]);

  const startAt = localDateTimeToUtc(payload.date, payload.startTime);
  const playEndAt = new Date(
    startAt.getTime() + bookingType.playDurationMinutes * 60 * 1000,
  );
  const endAt = new Date(startAt.getTime() + bookingType.totalHoldMinutes * 60 * 1000);
  const status = STATUS_TO_PRISMA[payload.status];
  const approvedByUserId =
    status === PrismaBookingStatus.APPROVED ? requestedByUserId : null;
  const approvedAt = status === PrismaBookingStatus.APPROVED ? new Date() : null;

  return {
    bookingTypeId: bookingType.id,
    startAt,
    playEndAt,
    endAt,
    requestedByUserId,
    approvedByUserId,
    approvedAt,
    paymentStatus,
    status,
    paymentMethod: null,
  };
}

export async function getTeams(): Promise<Team[]> {
  const teams = await prisma.team.findMany({
    orderBy: [{ isCrushTeam: "desc" }, { name: "asc" }],
  });

  return teams.map((team) => ({
    id: team.id,
    name: team.name,
    organization: team.organization,
    isCrushTeam: team.isCrushTeam,
    createdAt: team.createdAt.toISOString(),
    updatedAt: team.updatedAt.toISOString(),
  }));
}

export async function getFields(): Promise<Field[]> {
  const fields = await prisma.field.findMany({
    where: { isActive: true },
    orderBy: [{ priorityRank: "asc" }, { name: "asc" }],
  });

  return fields.map((field) => ({
    id: field.id,
    name: field.name,
    location: field.location,
    priorityRank: field.priorityRank,
    isActive: field.isActive,
    createdAt: field.createdAt.toISOString(),
    updatedAt: field.updatedAt.toISOString(),
  }));
}

export async function getBookingTypes(): Promise<BookingType[]> {
  const bookingTypes = await prisma.bookingType.findMany({
    where: { isActive: true },
    orderBy: { code: "asc" },
  });

  return bookingTypes.map((bookingType) => ({
    id: bookingType.id,
    code: bookingType.code as BookingTypeCode,
    name: bookingType.name,
    playDurationMinutes: bookingType.playDurationMinutes,
    bufferAfterMinutes: bookingType.bufferAfterMinutes,
    totalHoldMinutes: bookingType.totalHoldMinutes,
    priceCents: bookingType.priceCents,
    isExternalAllowed: bookingType.isExternalAllowed,
    isActive: bookingType.isActive,
    createdAt: bookingType.createdAt.toISOString(),
    updatedAt: bookingType.updatedAt.toISOString(),
  }));
}

export async function getReservations() {
  const bookings = await prisma.booking.findMany({
    include: {
      bookingType: true,
    },
    orderBy: { startAt: "asc" },
  });

  return bookings.map(mapBooking);
}

export async function createReservation(payload: ReservationInput) {
  try {
    const writeInput = await buildBookingWriteInput(payload);

    if (writeInput.status === PrismaBookingStatus.APPROVED) {
      await ensureNoApprovedOverlap(payload.fieldId, writeInput.startAt, writeInput.endAt);
    }

    const booking = await prisma.booking.create({
      data: {
        fieldId: payload.fieldId,
        teamId: payload.teamId,
        notes: payload.notes.trim() || null,
        ...writeInput,
      },
      include: {
        bookingType: true,
      },
    });

    return mapBooking(booking);
  } catch (error) {
    const conflict = mapConflict(error);

    if (conflict) {
      throw new Error(conflict.message);
    }

    throw error;
  }
}

export async function updateReservation(id: string, payload: ReservationInput) {
  try {
    const writeInput = await buildBookingWriteInput(payload);

    const existing = await prisma.booking.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new Error("Reservation not found.");
    }

    if (writeInput.status === PrismaBookingStatus.APPROVED) {
      await ensureNoApprovedOverlap(payload.fieldId, writeInput.startAt, writeInput.endAt, id);
    }

    const booking = await prisma.booking.update({
      where: { id },
      data: {
        fieldId: payload.fieldId,
        teamId: payload.teamId,
        notes: payload.notes.trim() || null,
        ...writeInput,
      },
      include: {
        bookingType: true,
      },
    });

    return mapBooking(booking);
  } catch (error) {
    const conflict = mapConflict(error);

    if (conflict) {
      throw new Error(conflict.message);
    }

    throw error;
  }
}

export async function approveReservation(id: string) {
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { bookingType: true },
  });

  if (!booking) {
    throw new Error("Reservation not found.");
  }

  const approverId = await getDefaultRequesterUserId();

  try {
    await ensureNoApprovedOverlap(booking.fieldId, booking.startAt, booking.endAt, id);

    const updatedBooking = await prisma.booking.update({
      where: { id },
      data: {
        status: PrismaBookingStatus.APPROVED,
        approvedByUserId: approverId,
        approvedAt: new Date(),
      },
      include: {
        bookingType: true,
      },
    });

    return mapBooking(updatedBooking);
  } catch (error) {
    const conflict = mapConflict(error);

    if (conflict) {
      throw new Error(conflict.message);
    }

    throw error;
  }
}

export async function deleteReservation(id: string) {
  try {
    await prisma.booking.delete({
      where: { id },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new Error("Reservation not found.");
    }

    throw error;
  }
}
