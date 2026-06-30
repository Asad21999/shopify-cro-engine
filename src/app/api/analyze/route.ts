import { NextResponse } from "next/server";
import { z } from "zod";
import { runAudit } from "@/server/engine/audit-engine";

export const runtime = "nodejs";
export const maxDuration = 120;

const requestSchema = z.object({
  storeUrl: z.string().url(),
  competitorUrl: z.string().url().optional().or(z.literal("")),
});

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const report = await runAudit({
      storeUrl: body.storeUrl,
      competitorUrl: body.competitorUrl || undefined,
    });
    return NextResponse.json(report, {
      headers: {
        "cache-control": "s-maxage=1800, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    return NextResponse.json(
      {
        error: message,
      },
      { status: 400 },
    );
  }
}
