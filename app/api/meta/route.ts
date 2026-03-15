import { NextResponse } from "next/server";

import { getFields, getTeams } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const [fields, teams] = await Promise.all([getFields(), getTeams()]);
  return NextResponse.json({ fields, teams });
}
