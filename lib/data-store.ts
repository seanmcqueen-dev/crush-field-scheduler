import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { FIELDS } from "@/lib/constants";
import { isOverlapping } from "@/lib/utils";
import type {
  Reservation,
  ReservationConflict,
  ReservationInput,
  Team,
} from "@/lib/types";

const dataDir = path.join(process.cwd(), "data");
const reservationsFile = path.join(dataDir, "reservations.json");
const teamsFile = path.join(dataDir, "teams.json");

async function ensureStore() {
  await mkdir(dataDir, { recursive: true });
}

async function readJsonFile<T>(filePath: string): Promise<T> {
  await ensureStore();
  const content = await readFile(filePath, "utf8");
  return JSON.parse(content) as T;
}

async function writeJsonFile<T>(filePath: string, data: T) {
  await ensureStore();
  await writeFile(filePath, JSON.stringify(data, null, 2));
}

export async function getTeams() {
  return readJsonFile<Team[]>(teamsFile);
}

export async function getFields() {
  return FIELDS;
}

export async function getReservations() {
  const reservations = await readJsonFile<Reservation[]>(reservationsFile);
  return reservations.sort((a, b) => {
    const left = `${a.date}T${a.startTime}`;
    const right = `${b.date}T${b.startTime}`;
    return left.localeCompare(right);
  });
}

function validateReservation(payload: ReservationInput) {
  if (!payload.title.trim()) {
    throw new Error("Title is required.");
  }

  if (!payload.fieldId.trim()) {
    throw new Error("Field is required.");
  }

  if (payload.startTime >= payload.endTime) {
    throw new Error("End time must be after the start time.");
  }
}

function getConflict(
  reservations: Reservation[],
  payload: ReservationInput,
  excludeId?: string,
): ReservationConflict | null {
  const existing = reservations.find((reservation) => {
    if (excludeId && reservation.id === excludeId) {
      return false;
    }

    return (
      reservation.status === "approved" &&
      payload.status === "approved" &&
      reservation.fieldId === payload.fieldId &&
      reservation.date === payload.date &&
      isOverlapping(
        reservation.startTime,
        reservation.endTime,
        payload.startTime,
        payload.endTime,
      )
    );
  });

  if (!existing) {
    return null;
  }

  return {
    conflictingReservationId: existing.id,
    message: `Conflicts with "${existing.title}" on the same field.`,
  };
}

export async function createReservation(payload: ReservationInput) {
  validateReservation(payload);
  const reservations = await getReservations();
  const conflict = getConflict(reservations, payload);

  if (conflict) {
    throw new Error(conflict.message);
  }

  const timestamp = new Date().toISOString();
  const reservation: Reservation = {
    ...payload,
    id: crypto.randomUUID(),
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await writeJsonFile(reservationsFile, [...reservations, reservation]);
  return reservation;
}

export async function updateReservation(id: string, payload: ReservationInput) {
  validateReservation(payload);
  const reservations = await getReservations();
  const index = reservations.findIndex((reservation) => reservation.id === id);

  if (index === -1) {
    throw new Error("Reservation not found.");
  }

  const conflict = getConflict(reservations, payload, id);
  if (conflict) {
    throw new Error(conflict.message);
  }

  const updatedReservation: Reservation = {
    ...reservations[index],
    ...payload,
    updatedAt: new Date().toISOString(),
  };

  reservations[index] = updatedReservation;
  await writeJsonFile(reservationsFile, reservations);
  return updatedReservation;
}

export async function approveReservation(id: string) {
  const reservations = await getReservations();
  const index = reservations.findIndex((reservation) => reservation.id === id);

  if (index === -1) {
    throw new Error("Reservation not found.");
  }

  const reservation = reservations[index];
  const conflict = getConflict(reservations, { ...reservation, status: "approved" }, id);
  if (conflict) {
    throw new Error(conflict.message);
  }

  const updatedReservation: Reservation = {
    ...reservation,
    status: "approved",
    updatedAt: new Date().toISOString(),
  };

  reservations[index] = updatedReservation;
  await writeJsonFile(reservationsFile, reservations);
  return updatedReservation;
}

export async function deleteReservation(id: string) {
  const reservations = await getReservations();
  const nextReservations = reservations.filter((reservation) => reservation.id !== id);

  if (nextReservations.length === reservations.length) {
    throw new Error("Reservation not found.");
  }

  await writeJsonFile(reservationsFile, nextReservations);
}
