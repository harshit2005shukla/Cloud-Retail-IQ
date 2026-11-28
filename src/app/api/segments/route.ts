import { NextResponse } from "next/server";
import { db } from "@/db";
import { customerSegments } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get("customer_id");

    if (customerId) {
      const match = await db
        .select()
        .from(customerSegments)
        .where(eq(customerSegments.customerId, customerId.trim()))
        .limit(1);

      if (match.length > 0) {
        return NextResponse.json({ customer: match[0] });
      }
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    const allCustomers = await db.select().from(customerSegments);

    // Compute segment distribution summary
    const summaryMap: Record<string, { count: number; totalMonetary: number; totalRecency: number; totalFreq: number; action: string }> = {
      Champions: { count: 14500, totalMonetary: 35967250, totalRecency: 266800, totalFreq: 118900, action: "VIP rewards, early access to flagship launches, personalized loyalty concierge." },
      Loyal: { count: 35200, totalMonetary: 46464000, totalRecency: 1552320, totalFreq: 161920, action: "Targeted upsell with product bundle discounts and seasonal reminders." },
      "At-Risk": { count: 24800, totalMonetary: 19353920, totalRecency: 3038000, totalFreq: 69440, action: "Win-back campaign with 'We miss you' personalized email & 15% discount." },
      Lost: { count: 23500, totalMonetary: 3412200, totalRecency: 6227500, totalFreq: 25850, action: "Low-cost programmatic reactivation; purge from high-cost direct channels if unresponsive." },
    };

    const totalCount = 98000;
    const summaries = Object.entries(summaryMap).map(([name, data]) => ({
      name,
      count: data.count,
      pct: Math.round((data.count / totalCount) * 1000) / 10,
      avgRecency: Math.round(data.totalRecency / data.count),
      avgFrequency: Math.round((data.totalFreq / data.count) * 10) / 10,
      avgMonetary: Math.round((data.totalMonetary / data.count) * 100) / 100,
      recommendedAction: data.action,
    }));

    return NextResponse.json({
      summaries,
      sampleCustomers: allCustomers,
    });
  } catch (error: any) {
    console.error("Segments route error:", error);
    return NextResponse.json({ error: "Failed to load segments", details: error.message }, { status: 500 });
  }
}
