import { NextResponse } from "next/server";
import { db } from "@/db";
import { etlRuns } from "@/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    const runs = await db.select().from(etlRuns).orderBy(desc(etlRuns.executionDate));
    return NextResponse.json({ runs });
  } catch (error: any) {
    console.error("ETL route error:", error);
    return NextResponse.json({ error: "Failed to load ETL runs", details: error.message }, { status: 500 });
  }
}
