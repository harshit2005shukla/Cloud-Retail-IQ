"""
Authentication Router for FastAPI.
Provides POST /auth/login issuing JWT tokens with RBAC claims.
"""
from datetime import timedelta
from fastapi import APIRouter, HTTPException, status
from schemas import LoginRequest, TokenResponse
from auth import create_access_token, MOCK_USERS

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=TokenResponse)
def login(credentials: LoginRequest):
    email = credentials.email.lower()
    
    # Check users
    if email == "admin@cloudretail.iq" and credentials.password == "Admin@123456":
        role = "admin"
        name = "Marcus Vance (Staff Data Eng)"
    elif email == "analyst@cloudretail.iq" and credentials.password == "Analyst@123456":
        role = "analyst"
        name = "Sophia Chen (BI & Analytics)"
    else:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        data={"sub": email, "role": role, "name": name},
        expires_delta=timedelta(hours=24)
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        role=role,
        name=name,
        email=email,
    )
