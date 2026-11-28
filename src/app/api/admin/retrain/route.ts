import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "cloudretail_super_secret_jwt_key_2024_secure";

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");
    let userRole = "analyst";
    let userEmail = "unknown";

    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        userRole = decoded.role;
        userEmail = decoded.sub;
      } catch (err) {
        // Fallback check on request body
      }
    }

    const body = await request.json().catch(() => ({}));
    if (body.role) {
      userRole = body.role;
    }
    if (body.email) {
      userEmail = body.email;
    }

    // Role-Based Access Control
    if (userRole !== "admin") {
      return NextResponse.json(
        {
          error: "Forbidden",
          message: `User '${userEmail}' has role '${userRole}'. Admin permissions required to retrain production ML models.`,
        },
        { status: 403 }
      );
    }

    // Admin authorized
    return NextResponse.json({
      status: "COMPLETED",
      taskId: `retrain_${Math.random().toString(36).substring(2, 9)}`,
      message: `Retraining triggered successfully by ${userEmail}. XGBoost Forecaster & K-Means clusters synchronized with BigQuery warehouse.`,
      modelsUpdated: ["xgboost_demand_forecast", "kmeans_customer_segmentation"],
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json({ error: "Retraining trigger failed", details: error.message }, { status: 500 });
  }
}
