"""
Pydantic Schemas for Request & Response serialization.
"""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class LoginRequest(BaseModel):
    email: str = Field(..., json_schema_extra={"example": "admin@cloudretail.iq"})
    password: str = Field(..., json_schema_extra={"example": "Admin@123456"})

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    name: str
    email: str

class UserPayload(BaseModel):
    email: str
    role: str
    name: str

class MonthlyTrendItem(BaseModel):
    month: str
    revenue: float
    orders: int
    aov: float
    active_customers: int

class KPIOverview(BaseModel):
    total_revenue: float
    total_orders: int
    average_order_value: float
    repeat_customer_rate: float
    delivered_on_time_rate: float
    monthly_growth_rate: float
    recent_trends: List[MonthlyTrendItem]

class ForecastPoint(BaseModel):
    date: str
    actual_sales: Optional[float] = None
    predicted_sales: float
    lower_bound: float
    upper_bound: float

class ForecastResponse(BaseModel):
    product_category: str
    horizon_days: int
    model_version: str
    mae: float
    rmse: float
    mape: float
    r2_score: float
    forecast_points: List[ForecastPoint]

class CustomerSegmentItem(BaseModel):
    segment_name: str
    customer_count: int
    percentage: float
    avg_recency_days: float
    avg_frequency: float
    avg_monetary: float
    recommended_action: str

class CustomerDetailResponse(BaseModel):
    customer_id: str
    customer_city: str
    customer_state: str
    recency_days: int
    frequency: int
    monetary: float
    segment: str
    r_score: int
    f_score: int
    m_score: int
    recommended_action: str

class RetrainRequest(BaseModel):
    models: Optional[List[str]] = ["xgboost_demand_forecast", "kmeans_customer_segmentation"]
    hyperparameter_tuning: Optional[bool] = False

class RetrainResponse(BaseModel):
    status: str
    task_id: str
    message: str
    updated_models: List[str]
    duration_seconds: float

class HealthResponse(BaseModel):
    status: str
    environment: str
    version: str
    database_connected: bool
    bigquery_connected: bool

# NLP Schemas
class SentimentAnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=2, json_schema_extra={"example": "O produto chegou quebrado e atrasou 15 dias"})

class SentimentAnalyzeResponse(BaseModel):
    text: str
    cleaned_text: str
    sentiment: str
    confidence: float
    probabilities: Dict[str, float]
    detected_topic: Optional[str] = None

class ComplaintTopicItem(BaseModel):
    topic_id: str
    topic_name: str
    count: int
    percentage: float
    top_words: List[str]
    description: str

class ComplaintTopicsResponse(BaseModel):
    total_negative_reviews: int
    topics: List[ComplaintTopicItem]
    sentiment_distribution: Dict[str, float]

class SellerSentimentResponse(BaseModel):
    seller_id: str
    total_reviews: int
    positive_count: int
    neutral_count: int
    negative_count: int
    positive_pct: float
    negative_pct: float
    avg_rating: float
    primary_complaint_theme: str
    recent_reviews: List[Dict[str, Any]]
