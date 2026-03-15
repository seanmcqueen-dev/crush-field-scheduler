import { NextResponse } from "next/server";

import { createReservation, getReservations } from "@/lib/data-store";
import type { ReservationInput } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const reservations = await getReservations();
  return NextResponse.json({ reservations });
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as ReservationInput;
    const reservation = await createReservation(payload);
    return NextResponse.json({ reservation }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create reservation.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
