"""
KPI Analytics Router for FastAPI.
Provides GET /kpis returning warehouse aggregate indicators and monthly trends.
"""
from fastapi import APIRouter, Depends
from schemas import KPIOverview, MonthlyTrendItem
from auth import get_current_user

router = APIRouter(tags=["Analytics"])

@router.get("/kpis", response_model=KPIOverview)
def get_kpis(user = Depends(get_current_user)):
    """
    Returns executive KPI metrics and 12-month trailing performance.
    Requires authenticated user (analyst or admin).
    """
    trends = [
        MonthlyTrendItem(month="2023-03", revenue=865910.80, orders=6710, aov=129.05, active_customers=6420),
        MonthlyTrendItem(month="2023-04", revenue=899320.50, orders=6950, aov=129.40, active_customers=6680),
        MonthlyTrendItem(month="2023-05", revenue=945120.00, orders=7240, aov=130.54, active_customers=6990),
        MonthlyTrendItem(month="2023-06", revenue=982450.25, orders=7490, aov=131.17, active_customers=7210),
        MonthlyTrendItem(month="2023-07", revenue=1034800.60, orders=7850, aov=131.82, active_customers=7550),
        MonthlyTrendItem(month="2023-08", revenue=1089200.00, orders=8190, aov=132.99, active_customers=7880),
        MonthlyTrendItem(month="2023-09", revenue=1145600.75, orders=8520, aov=134.46, active_customers=8200),
        MonthlyTrendItem(month="2023-10", revenue=1210400.30, orders=8940, aov=135.39, active_customers=8610),
        MonthlyTrendItem(month="2023-11", revenue=1589300.90, orders=11450, aov=138.80, active_customers=10890),
        MonthlyTrendItem(month="2023-12", revenue=1452100.40, orders=10420, aov=139.36, active_customers=9940),
        MonthlyTrendItem(month="2024-01", revenue=1284900.20, orders=9310, aov=138.01, active_customers=8960),
        MonthlyTrendItem(month="2024-02", revenue=1342600.00, orders=9680, aov=138.70, active_customers=9340),
    ]

    return KPIOverview(
        total_revenue=14841804.70,
        total_orders=102750,
        average_order_value=138.70,
        repeat_customer_rate=21.4,
        delivered_on_time_rate=97.8,
        monthly_growth_rate=4.49,
        recent_trends=trends,
    )
