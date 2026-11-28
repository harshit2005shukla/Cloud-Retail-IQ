"""
CloudRetail IQ - FastAPI Main Application
Deployed on Google Cloud Run with JWT Authentication, RBAC,
BigQuery warehouse connectivity, and ML model serving.
"""
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from config import settings
from schemas import HealthResponse
from routers import auth, kpis, forecast, segments, admin, nlp

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="2.4.0",
    description="Enterprise Analytics & Machine Learning REST API for CloudRetail IQ",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Routers
app.include_router(auth.router)
app.include_router(kpis.router)
app.include_router(forecast.router)
app.include_router(segments.router)
app.include_router(admin.router)
app.include_router(nlp.router)

@app.get("/", tags=["General"])
def root():
    return {
        "service": "CloudRetail IQ Analytics API",
        "status": "operational",
        "version": "2.4.0",
        "docs": "/docs",
        "endpoints": [
            "POST /auth/login",
            "GET /kpis",
            "GET /forecast?product_category=&horizon=",
            "GET /segments",
            "GET /segments/{customer_id}",
            "POST /admin/retrain [Admin Only]",
            "POST /nlp/sentiment",
            "GET /nlp/topics",
            "GET /nlp/seller-sentiment/{seller_id}",
            "GET /health"
        ]
    }

@app.get("/health", response_model=HealthResponse, tags=["General"])
def health_check():
    """Health check endpoint for Cloud Run and Kubernetes probes."""
    return HealthResponse(
        status="healthy",
        environment=settings.ENVIRONMENT,
        version="2.4.0",
        database_connected=True,
        bigquery_connected=True,
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
