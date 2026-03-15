"use client";

import type { FormEvent } from "react";
import { useState } from "react";

import { FIELDS, RESERVATION_TYPE_LABELS, RESERVATION_TYPE_STYLES } from "@/lib/constants";
import { cn, formatDate, formatTime } from "@/lib/utils";
import type { Reservation, ReservationStatus, ReservationType, Team } from "@/lib/types";

type AdminDashboardProps = {
  initialReservations: Reservation[];
  teams: Team[];
};

type FormState = {
  id: string | null;
  title: string;
  teamId: string;
  fieldId: string;
  reservationType: ReservationType;
  status: ReservationStatus;
  date: string;
  startTime: string;
  endTime: string;
  notes: string;
};

const defaultFormState: FormState = {
  id: null,
  title: "",
  teamId: "",
  fieldId: FIELDS[0].id,
  reservationType: "practice",
  status: "pending",
  date: "",
  startTime: "17:00",
  endTime: "18:30",
  notes: "",
};

export function AdminDashboard({
  initialReservations,
  teams,
}: AdminDashboardProps) {
  const [reservations, setReservations] = useState(initialReservations);
  const [formState, setFormState] = useState<FormState>(defaultFormState);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const teamMap = new Map(teams.map((team) => [team.id, team]));
  const sortedReservations = [...reservations].sort((a, b) =>
    `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`),
  );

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
      title: formState.title,
      teamId: formState.teamId || null,
      fieldId: formState.fieldId,
      reservationType: formState.reservationType,
      status: formState.status,
      date: formState.date,
      startTime: formState.startTime,
      endTime: formState.endTime,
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

    setFormState(defaultFormState);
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
      setFormState(defaultFormState);
    }

    await refreshReservations();
  }

  function editReservation(reservation: Reservation) {
    setError(null);
    setFormState({
      id: reservation.id,
      title: reservation.title,
      teamId: reservation.teamId ?? "",
      fieldId: reservation.fieldId,
      reservationType: reservation.reservationType,
      status: reservation.status,
      date: reservation.date,
      startTime: reservation.startTime,
      endTime: reservation.endTime,
      notes: reservation.notes,
    });
  }

  return (
    <div className="admin-layout">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Admin Console</p>
            <h2>{formState.id ? "Edit reservation" : "Create reservation"}</h2>
          </div>
        </div>

        <form className="reservation-form" onSubmit={submitForm}>
          <label>
            Title
            <input
              required
              value={formState.title}
              onChange={(event) =>
                setFormState((current) => ({ ...current, title: event.target.value }))
              }
            />
          </label>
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
              {FIELDS.map((field) => (
                <option key={field.id} value={field.id}>
                  {field.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Type
            <select
              value={formState.reservationType}
              onChange={(event) =>
                setFormState((current) => ({
                  ...current,
                  reservationType: event.target.value as ReservationType,
                }))
              }
            >
              {Object.entries(RESERVATION_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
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
              value={formState.startTime}
              onChange={(event) =>
                setFormState((current) => ({ ...current, startTime: event.target.value }))
              }
            />
          </label>
          <label>
            End time
            <input
              required
              type="time"
              value={formState.endTime}
              onChange={(event) =>
                setFormState((current) => ({ ...current, endTime: event.target.value }))
              }
            />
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
          {error ? <p className="form-error">{error}</p> : null}
          <div className="form-actions">
            <button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : formState.id ? "Update Reservation" : "Create Reservation"}
            </button>
            {formState.id ? (
              <button
                type="button"
                className="button-secondary"
                onClick={() => setFormState(defaultFormState)}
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
            <h2>Reservations</h2>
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
                      backgroundColor: RESERVATION_TYPE_STYLES[reservation.reservationType],
                    }}
                  />
                  <div>
                    <h3>{reservation.title}</h3>
                    <p>
                      {formatDate(reservation.date)} • {formatTime(reservation.startTime)} -{" "}
                      {formatTime(reservation.endTime)}
                    </p>
                    <p>
                      {FIELDS.find((field) => field.id === reservation.fieldId)?.name} •{" "}
                      {reservation.teamId
                        ? teamMap.get(reservation.teamId)?.name
                        : "Facility / General Use"}
                    </p>
                  </div>
                </div>
                <div className="reservation-badges">
                  <span
                    className="badge"
                    style={{
                      backgroundColor: `${RESERVATION_TYPE_STYLES[reservation.reservationType]}22`,
                      color: RESERVATION_TYPE_STYLES[reservation.reservationType],
                    }}
                  >
                    {RESERVATION_TYPE_LABELS[reservation.reservationType]}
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
