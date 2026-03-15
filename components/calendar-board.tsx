import { Fragment } from "react";

import { FIELDS, RESERVATION_TYPE_LABELS, RESERVATION_TYPE_STYLES } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/utils";
import type { Reservation, Team } from "@/lib/types";

type CalendarBoardProps = {
  dates: string[];
  reservations: Reservation[];
  teams: Team[];
};

export function CalendarBoard({ dates, reservations, teams }: CalendarBoardProps) {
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

        {FIELDS.map((field) => (
          <Fragment key={field.id}>
            <div key={`${field.id}-label`} className="calendar-cell sticky-left field-label">
              <strong>{field.name}</strong>
              <span>{field.surface}</span>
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
                            borderColor: RESERVATION_TYPE_STYLES[reservation.reservationType],
                          }}
                        >
                          <p className="event-type">
                            {RESERVATION_TYPE_LABELS[reservation.reservationType]}
                          </p>
                          <h3>{reservation.title}</h3>
                          <p className="event-meta">
                            {formatTime(reservation.startTime)} - {formatTime(reservation.endTime)}
                          </p>
                          <p className="event-meta">
                            {team ? team.name : "Facility / General Use"}
                          </p>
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
