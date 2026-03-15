import { NextResponse } from "next/server";

import { approveReservation } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const reservation = await approveReservation(id);
    return NextResponse.json({ reservation });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to approve reservation.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
