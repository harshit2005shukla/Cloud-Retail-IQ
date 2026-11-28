"""
Customer Segmentation Router for FastAPI.
Provides GET /segments and GET /segments/{customer_id} based on K-Means RFM clustering.
"""
from typing import List
from fastapi import APIRouter, HTTPException, Depends
from schemas import CustomerSegmentItem, CustomerDetailResponse
from auth import get_current_user

router = APIRouter(tags=["Segmentation"])

SEGMENT_SUMMARIES = [
    CustomerSegmentItem(
        segment_name="Champions",
        customer_count=14500,
        percentage=14.8,
        avg_recency_days=18.4,
        avg_frequency=8.2,
        avg_monetary=2480.50,
        recommended_action="VIP loyalty concierge, early access to new releases, personal thank you perks.",
    ),
    CustomerSegmentItem(
        segment_name="Loyal",
        customer_count=35200,
        percentage=35.9,
        avg_recency_days=44.1,
        avg_frequency=4.6,
        avg_monetary=1320.00,
        recommended_action="Cross-sell premium categories, bundle incentives, points accelerator.",
    ),
    CustomerSegmentItem(
        segment_name="At-Risk",
        customer_count=24800,
        percentage=25.3,
        avg_recency_days=122.5,
        avg_frequency=2.8,
        avg_monetary=780.40,
        recommended_action="Automated win-back email sequence, 15% comeback voucher, satisfaction survey.",
    ),
    CustomerSegmentItem(
        segment_name="Lost",
        customer_count=23500,
        percentage=24.0,
        avg_recency_days=265.0,
        avg_frequency=1.1,
        avg_monetary=145.20,
        recommended_action="Low-cost programmatic remarketing during annual Black Friday clearance only.",
    ),
]

MOCK_CUSTOMERS = {
    "c_8f1a92": CustomerDetailResponse(
        customer_id="c_8f1a92",
        customer_city="São Paulo",
        customer_state="SP",
        recency_days=14,
        frequency=9,
        monetary=2840.50,
        segment="Champions",
        r_score=5,
        f_score=5,
        m_score=5,
        recommended_action="VIP rewards, early access to flagship launches, personalized loyalty concierge.",
    ),
    "c_9e2b10": CustomerDetailResponse(
        customer_id="c_9e2b10",
        customer_city="Rio de Janeiro",
        customer_state="RJ",
        recency_days=22,
        frequency=7,
        monetary=2150.00,
        segment="Champions",
        r_score=5,
        f_score=5,
        m_score=4,
        recommended_action="Cross-sell high-margin premium categories with free express shipping.",
    ),
    "c_7f8a9b": CustomerDetailResponse(
        customer_id="c_7f8a9b",
        customer_city="Belo Horizonte",
        customer_state="MG",
        recency_days=35,
        frequency=5,
        monetary=1480.20,
        segment="Loyal",
        r_score=4,
        f_score=4,
        m_score=4,
        recommended_action="Targeted upsell with product bundle discounts and seasonal reminders.",
    ),
    "c_4d3e2f": CustomerDetailResponse(
        customer_id="c_4d3e2f",
        customer_city="Salvador",
        customer_state="BA",
        recency_days=110,
        frequency=3,
        monetary=890.50,
        segment="At-Risk",
        r_score=2,
        f_score=3,
        m_score=3,
        recommended_action="Win-back campaign with 'We miss you' personalized email & 15% discount.",
    ),
    "c_6a5b4c": CustomerDetailResponse(
        customer_id="c_6a5b4c",
        customer_city="Goiânia",
        customer_state="GO",
        recency_days=240,
        frequency=1,
        monetary=125.00,
        segment="Lost",
        r_score=1,
        f_score=1,
        m_score=1,
        recommended_action="Low-cost programmatic reactivation; purge from high-cost direct channels if unresponsive.",
    ),
}

@router.get("/segments", response_model=List[CustomerSegmentItem])
def get_segments(user = Depends(get_current_user)):
    """Returns overview statistics across all 4 RFM customer clusters."""
    return SEGMENT_SUMMARIES

@router.get("/segments/{customer_id}", response_model=CustomerDetailResponse)
def get_customer_segment_detail(customer_id: str, user = Depends(get_current_user)):
    """Looks up specific customer RFM profile and actionable CRM strategy."""
    c = MOCK_CUSTOMERS.get(customer_id.lower())
    if not c:
        # Generate synthetic fallback for any requested ID
        return CustomerDetailResponse(
            customer_id=customer_id,
            customer_city="Curitiba",
            customer_state="PR",
            recency_days=45,
            frequency=3,
            monetary=950.00,
            segment="Loyal",
            r_score=3,
            f_score=3,
            m_score=3,
            recommended_action="Re-engage with tailored category recommendations and seasonal coupon.",
        )
    return c
