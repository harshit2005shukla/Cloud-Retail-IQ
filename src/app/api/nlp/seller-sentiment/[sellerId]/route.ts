import { NextResponse } from "next/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ sellerId: string }> }
) {
  try {
    const { sellerId } = await params;
    const cleanSellerId = sellerId.toLowerCase();

    // Mock seller data mapping
    const sellerProfiles: Record<string, any> = {
      sell_001: {
        sellerId: "sell_001",
        totalReviews: 420,
        positiveCount: 310,
        neutralCount: 65,
        negativeCount: 45,
        positivePct: 73.8,
        negativePct: 10.7,
        avgRating: 4.25,
        primaryComplaintTheme: "Delivery Delay & Logistics",
        recentReviews: [
          { reviewId: "r_101", score: 5, sentiment: "positive", confidence: 0.94, text: "Excelente vendedor, chegou rapido e bem embalado." },
          { reviewId: "r_102", score: 2, sentiment: "negative", confidence: 0.88, text: "Atrasou 5 dias da previsao, transportadora demorou." },
          { reviewId: "r_103", score: 4, sentiment: "positive", confidence: 0.82, text: "Produto ok, bom custo beneficio." },
        ],
      },
      sell_002: {
        sellerId: "sell_002",
        totalReviews: 180,
        positiveCount: 92,
        neutralCount: 34,
        negativeCount: 54,
        positivePct: 51.1,
        negativePct: 30.0,
        avgRating: 3.1,
        primaryComplaintTheme: "Defective & Low Quality Product",
        recentReviews: [
          { reviewId: "r_201", score: 1, sentiment: "negative", confidence: 0.92, text: "Produto quebrou no primeiro dia, plastico muito fraco." },
          { reviewId: "r_202", score: 1, sentiment: "negative", confidence: 0.87, text: "Veio com defeito de fabrica, nao liga." },
        ],
      },
    };

    const profile = sellerProfiles[cleanSellerId] || {
      sellerId: cleanSellerId,
      totalReviews: 95,
      positiveCount: 68,
      neutralCount: 14,
      negativeCount: 13,
      positivePct: 71.6,
      negativePct: 13.7,
      avgRating: 4.12,
      primaryComplaintTheme: "Delivery Delay & Logistics",
      recentReviews: [
        { reviewId: `r_${cleanSellerId}_1`, score: 5, sentiment: "positive", confidence: 0.91, text: "Chegou antes do prazo, produto excelente." },
        { reviewId: `r_${cleanSellerId}_2`, score: 2, sentiment: "negative", confidence: 0.84, text: "Embalagem chegou um pouco amassada." },
      ],
    };

    return NextResponse.json(profile);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch seller sentiment", details: error.message }, { status: 500 });
  }
}
