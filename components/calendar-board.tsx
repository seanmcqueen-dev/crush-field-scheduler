import { Fragment } from "react";

import { BOOKING_TYPE_LABELS, BOOKING_TYPE_STYLES } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/utils";
import type { Field, Reservation, Team } from "@/lib/types";

type CalendarBoardProps = {
  dates: string[];
  reservations: Reservation[];
  teams: Team[];
  fields: Field[];
};

export function CalendarBoard({ dates, reservations, teams, fields }: CalendarBoardProps) {
  const teamMap = new Map(teams.map((team) => [team.id, team]));

  return (
    <div className="calendar-scroll">
      <div className="calendar-grid">
        <div className="calendar-cell calendar-head sticky-left">Field</div>
        {dates.map((date) => (
          <div key={date} className="calendar-cell calendar-head">
            {formatDate(date)}
          </div>
        ))}

        {fields.map((field) => (
          <Fragment key={field.id}>
            <div key={`${field.id}-label`} className="calendar-cell sticky-left field-label">
              <strong>{field.name}</strong>
              <span>{field.location}</span>
            </div>
            {dates.map((date) => {
              const items = reservations.filter(
                (reservation) =>
                  reservation.fieldId === field.id &&
                  reservation.date === date &&
                  reservation.status === "approved",
              );

              return (
                <div key={`${field.id}-${date}`} className="calendar-cell day-column">
                  {items.length === 0 ? (
                    <div className="availability-card available">
                      <span>Available</span>
                    </div>
                  ) : (
                    items.map((reservation) => {
                      const team = reservation.teamId
                        ? teamMap.get(reservation.teamId) ?? null
                        : null;

                      return (
                        <article
                          key={reservation.id}
                          className="event-card"
                          style={{
                            borderColor: BOOKING_TYPE_STYLES[reservation.bookingTypeCode],
                          }}
                        >
                          <p className="event-type">
                            {BOOKING_TYPE_LABELS[reservation.bookingTypeCode]}
                          </p>
                          <h3>{team ? team.name : "Facility / General Use"}</h3>
                          <p className="event-meta">
                            {formatTime(reservation.startTime)} -{" "}
                            {formatTime(reservation.playEndTime)}
                          </p>
                          <p className="event-meta">Held through {formatTime(reservation.endTime)}</p>
                        </article>
                      );
                    })
                  )}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
