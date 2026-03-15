import { NextResponse } from "next/server";

import { deleteReservation, updateReservation } from "@/lib/data-store";
import type { ReservationInput } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const payload = (await request.json()) as ReservationInput;
    const reservation = await updateReservation(id, payload);
    return NextResponse.json({ reservation });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update reservation.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    await deleteReservation(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to delete reservation.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
