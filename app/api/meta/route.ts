import { NextResponse } from "next/server";

import { getBookingTypes, getFields, getTeams } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const [fields, teams, bookingTypes] = await Promise.all([
    getFields(),
    getTeams(),
    getBookingTypes(),
  ]);
  return NextResponse.json({ fields, teams, bookingTypes });
}
