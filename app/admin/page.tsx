import { AdminDashboard } from "@/components/admin-dashboard";
import { getBookingTypes, getFields, getReservations, getTeams } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [reservations, teams, fields, bookingTypes] = await Promise.all([
    getReservations(),
    getTeams(),
    getFields(),
    getBookingTypes(),
  ]);

  return (
    <div className="page-stack">
      <section className="hero hero-compact">
        <div>
          <p className="eyebrow">Operations</p>
          <h1>Manage reservations and approvals.</h1>
          <p className="hero-copy">
            Schedules are stored in Postgres with Prisma, including database-level
            protection against overlapping approved field holds.
          </p>
        </div>
      </section>
      <AdminDashboard
        initialReservations={reservations}
        teams={teams}
        fields={fields}
        bookingTypes={bookingTypes}
      />
    </div>
  );
}
