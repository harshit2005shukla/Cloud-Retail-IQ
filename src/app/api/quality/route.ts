import { NextResponse } from "next/server";
import { db } from "@/db";
import { dataQualityReports } from "@/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    const reports = await db
      .select()
      .from(dataQualityReports)
      .orderBy(desc(dataQualityReports.checkTimestamp));

    const total = reports.length;
    const passed = reports.filter((r) => r.passed).length;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 100;

    return NextResponse.json({
      passRate,
      totalChecks: total,
      passedCount: passed,
      failedCount: total - passed,
      reports,
    });
  } catch (error: any) {
    console.error("Quality route error:", error);
    return NextResponse.json({ error: "Failed to load quality reports", details: error.message }, { status: 500 });
  }
}
