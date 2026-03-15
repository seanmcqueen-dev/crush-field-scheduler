import { AdminDashboard } from "@/components/admin-dashboard";
import { getReservations, getTeams } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [reservations, teams] = await Promise.all([getReservations(), getTeams()]);

  return (
    <div className="page-stack">
      <section className="hero hero-compact">
        <div>
          <p className="eyebrow">Operations</p>
          <h1>Manage reservations and approvals.</h1>
          <p className="hero-copy">
            This prototype uses local JSON files as a datastore so you can validate the
            scheduling workflows before moving to a database.
          </p>
        </div>
      </section>
      <AdminDashboard initialReservations={reservations} teams={teams} />
    </div>
  );
}
