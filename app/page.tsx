import { CalendarBoard } from "@/components/calendar-board";
import { getReservations, getTeams } from "@/lib/data-store";
import { addDays, startOfWeek, toDateString } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const today = new Date();
  const weekStart = startOfWeek(today);
  const dates = Array.from({ length: 7 }, (_, index) =>
    toDateString(addDays(weekStart, index)),
  );
  const [reservations, teams] = await Promise.all([getReservations(), getTeams()]);

  return (
    <div className="page-stack">
      <section className="hero">
        <div>
          <p className="eyebrow">Public Availability</p>
          <h1>See what fields are open this week.</h1>
          <p className="hero-copy">
            Crush Athletics staff and families can check live field usage across all
            complexes, including practices, games, tournaments, and maintenance blocks.
          </p>
        </div>
        <div className="hero-card">
          <p>Current window</p>
          <strong>{dates[0]} to {dates[dates.length - 1]}</strong>
          <span>Approved reservations only are shown publicly.</span>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Weekly Board</p>
            <h2>Field availability</h2>
          </div>
        </div>
        <CalendarBoard dates={dates} reservations={reservations} teams={teams} />
      </section>
    </div>
  );
}
