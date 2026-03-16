"use client";

import type { FormEvent } from "react";
import { useState } from "react";

import { BOOKING_TYPE_LABELS, BOOKING_TYPE_STYLES } from "@/lib/constants";
import { addMinutesToTime, cn, formatCurrencyCents, formatDate, formatTime } from "@/lib/utils";
import type {
  BookingType,
  BookingTypeCode,
  Field,
  Reservation,
  ReservationStatus,
  Team,
} from "@/lib/types";

type AdminDashboardProps = {
  initialReservations: Reservation[];
  teams: Team[];
  fields: Field[];
  bookingTypes: BookingType[];
};

type FormState = {
  id: string | null;
  teamId: string;
  fieldId: string;
  bookingTypeCode: BookingTypeCode;
  status: ReservationStatus;
  date: string;
  startTime: string;
  notes: string;
};

function getDefaultFormState(fields: Field[], bookingTypes: BookingType[]): FormState {
  return {
    id: null,
    teamId: "",
    fieldId: fields[0]?.id ?? "",
    bookingTypeCode: (bookingTypes[0]?.code ?? "game") as BookingTypeCode,
    status: "pending",
    date: "",
    startTime: "17:00",
    notes: "",
  };
}

export function AdminDashboard({
  initialReservations,
  teams,
  fields,
  bookingTypes,
}: AdminDashboardProps) {
  const defaultFormState = getDefaultFormState(fields, bookingTypes);
  const [reservations, setReservations] = useState(initialReservations);
  const [formState, setFormState] = useState<FormState>(defaultFormState);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const teamMap = new Map(teams.map((team) => [team.id, team]));
  const fieldMap = new Map(fields.map((field) => [field.id, field]));
  const bookingTypeMap = new Map(bookingTypes.map((bookingType) => [bookingType.code, bookingType]));
  const selectedBookingType = bookingTypeMap.get(formState.bookingTypeCode) ?? bookingTypes[0];
  const sortedReservations = [...reservations].sort((a, b) => a.startAt.localeCompare(b.startAt));
  const playEndsAt = selectedBookingType
    ? addMinutesToTime(formState.startTime, selectedBookingType.playDurationMinutes)
    : formState.startTime;
  const holdEndsAt = selectedBookingType
    ? addMinutesToTime(formState.startTime, selectedBookingType.totalHoldMinutes)
    : formState.startTime;

  async function refreshReservations() {
    const response = await fetch("/api/reservations", { cache: "no-store" });
    const payload = (await response.json()) as { reservations: Reservation[] };
    setReservations(payload.reservations);
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError(null);

    const payload = {
      teamId: formState.teamId || null,
      fieldId: formState.fieldId,
      bookingTypeCode: formState.bookingTypeCode,
      status: formState.status,
      date: formState.date,
      startTime: formState.startTime,
      notes: formState.notes,
    };

    const endpoint = formState.id
      ? `/api/reservations/${formState.id}`
      : "/api/reservations";
    const method = formState.id ? "PUT" : "POST";

    const response = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(result.error ?? "Unable to save reservation.");
      setIsSaving(false);
      return;
    }

    setFormState(getDefaultFormState(fields, bookingTypes));
    await refreshReservations();
    setIsSaving(false);
  }

  async function approveReservation(id: string) {
    setError(null);
    const response = await fetch(`/api/reservations/${id}/approve`, {
      method: "PATCH",
    });
    const result = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(result.error ?? "Unable to approve reservation.");
      return;
    }

    await refreshReservations();
  }

  async function deleteReservation(id: string) {
    setError(null);
    const response = await fetch(`/api/reservations/${id}`, {
      method: "DELETE",
    });
    const result = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(result.error ?? "Unable to delete reservation.");
      return;
    }

    if (formState.id === id) {
      setFormState(getDefaultFormState(fields, bookingTypes));
    }

    await refreshReservations();
  }

  function editReservation(reservation: Reservation) {
    setError(null);
    setFormState({
      id: reservation.id,
      teamId: reservation.teamId ?? "",
      fieldId: reservation.fieldId,
      bookingTypeCode: reservation.bookingTypeCode,
      status: reservation.status,
      date: reservation.date,
      startTime: reservation.startTime,
      notes: reservation.notes,
    });
  }

  return (
    <div className="admin-layout">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Admin Console</p>
            <h2>{formState.id ? "Edit booking" : "Create booking"}</h2>
          </div>
        </div>

        <form className="reservation-form" onSubmit={submitForm}>
          <label>
            Team
            <select
              value={formState.teamId}
              onChange={(event) =>
                setFormState((current) => ({ ...current, teamId: event.target.value }))
              }
            >
              <option value="">Facility / General</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Field
            <select
              value={formState.fieldId}
              onChange={(event) =>
                setFormState((current) => ({ ...current, fieldId: event.target.value }))
              }
            >
              {fields.map((field) => (
                <option key={field.id} value={field.id}>
                  {field.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Type
            <select
              value={formState.bookingTypeCode}
              onChange={(event) =>
                setFormState((current) => ({
                  ...current,
                  bookingTypeCode: event.target.value as BookingTypeCode,
                }))
              }
            >
              {bookingTypes.map((bookingType) => (
                <option key={bookingType.id} value={bookingType.code}>
                  {BOOKING_TYPE_LABELS[bookingType.code as BookingTypeCode]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select
              value={formState.status}
              onChange={(event) =>
                setFormState((current) => ({
                  ...current,
                  status: event.target.value as ReservationStatus,
                }))
              }
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="denied">Denied</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
          <label>
            Date
            <input
              required
              type="date"
              value={formState.date}
              onChange={(event) =>
                setFormState((current) => ({ ...current, date: event.target.value }))
              }
            />
          </label>
          <label>
            Start time
            <input
              required
              type="time"
              step={1800}
              value={formState.startTime}
              onChange={(event) =>
                setFormState((current) => ({ ...current, startTime: event.target.value }))
              }
            />
          </label>
          <label>
            Play ends
            <input disabled value={playEndsAt} />
          </label>
          <label>
            Field hold ends
            <input disabled value={holdEndsAt} />
          </label>
          <label className="full-width">
            Notes
            <textarea
              rows={4}
              value={formState.notes}
              onChange={(event) =>
                setFormState((current) => ({ ...current, notes: event.target.value }))
              }
            />
          </label>
          {selectedBookingType ? (
            <p className="form-helper">
              {BOOKING_TYPE_LABELS[selectedBookingType.code]}: {selectedBookingType.playDurationMinutes}
              min play + {selectedBookingType.bufferAfterMinutes} min buffer, priced at{" "}
              {formatCurrencyCents(selectedBookingType.priceCents)}.
            </p>
          ) : null}
          {error ? <p className="form-error">{error}</p> : null}
          <div className="form-actions">
            <button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : formState.id ? "Update Booking" : "Create Booking"}
            </button>
            {formState.id ? (
              <button
                type="button"
                className="button-secondary"
                onClick={() => setFormState(getDefaultFormState(fields, bookingTypes))}
              >
                Cancel Edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Queue & Schedule</p>
            <h2>Bookings</h2>
          </div>
        </div>

        <div className="reservation-list">
          {sortedReservations.map((reservation) => (
            <article key={reservation.id} className="reservation-row">
              <div className="reservation-row-main">
                <div className="reservation-title-wrap">
                  <div
                    className="reservation-marker"
                    style={{
                      backgroundColor: BOOKING_TYPE_STYLES[reservation.bookingTypeCode],
                    }}
                  />
                  <div>
                    <h3>
                      {teamMap.get(reservation.teamId ?? "")?.name ?? "Facility / General Use"}
                    </h3>
                    <p>
                      {formatDate(reservation.date)} • {formatTime(reservation.startTime)} -{" "}
                      {formatTime(reservation.playEndTime)}
                    </p>
                    <p>
                      {fieldMap.get(reservation.fieldId)?.name} • Held until{" "}
                      {formatTime(reservation.endTime)}
                    </p>
                  </div>
                </div>
                <div className="reservation-badges">
                  <span
                    className="badge"
                    style={{
                      backgroundColor: `${BOOKING_TYPE_STYLES[reservation.bookingTypeCode]}22`,
                      color: BOOKING_TYPE_STYLES[reservation.bookingTypeCode],
                    }}
                  >
                    {BOOKING_TYPE_LABELS[reservation.bookingTypeCode]}
                  </span>
                  <span
                    className={cn(
                      "badge",
                      reservation.status === "approved" ? "badge-approved" : "badge-pending",
                    )}
                  >
                    {reservation.status}
                  </span>
                </div>
              </div>
              <div className="reservation-actions">
                {reservation.status === "pending" ? (
                  <button type="button" onClick={() => approveReservation(reservation.id)}>
                    Approve
                  </button>
                ) : null}
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => editReservation(reservation)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="button-danger"
                  onClick={() => deleteReservation(reservation.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
