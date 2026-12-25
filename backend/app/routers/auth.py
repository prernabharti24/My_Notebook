import secrets
from typing import Optional

from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.user import (
    AuthResponse,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    UserLogin,
    UserProfileUpdate,
    UserRegister,
    UserResponse,
)
from app.services import auth_service
from app.utils.dependencies import get_current_user
from app.utils.security import decode_refresh_token

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, response: Response, db: Session = Depends(get_db)):
    user = auth_service.register_user(db, payload)
    access_token, _ = auth_service.set_auth_cookies(response, user.id, remember_me=True)
    return AuthResponse(
        user=UserResponse.model_validate(user),
        message="Account created successfully.",
        access_token=access_token,
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: UserLogin, response: Response, db: Session = Depends(get_db)):
    user = auth_service.authenticate_user(db, payload)
    access_token, _ = auth_service.set_auth_cookies(
        response, user.id, remember_me=payload.remember_me
    )
    return AuthResponse(
        user=UserResponse.model_validate(user),
        message="Signed in successfully.",
        access_token=access_token,
    )


@router.post("/refresh", response_model=AuthResponse)
def refresh_session(
    response: Response,
    db: Session = Depends(get_db),
    refresh_token: Optional[str] = Cookie(default=None, alias="refresh_token"),
    csrf_cookie: Optional[str] = Cookie(default=None, alias="csrf_token"),
    x_csrf_token: Optional[str] = Header(default=None, alias="X-CSRF-Token"),
):
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token missing.",
        )

    if csrf_cookie:
        if not x_csrf_token or not secrets.compare_digest(csrf_cookie, x_csrf_token):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="CSRF token missing or invalid.",
            )

    payload = decode_refresh_token(refresh_token)
    if not payload or "sub" not in payload:
        auth_service.clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token expired or invalid.",
        )

    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user:
        auth_service.clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found.",
        )

    remember_me = bool(payload.get("remember_me", False))
    access_token, _ = auth_service.set_auth_cookies(
        response, user.id, remember_me=remember_me
    )
    return AuthResponse(
        user=UserResponse.model_validate(user),
        message="Session refreshed.",
        access_token=access_token,
    )


@router.post("/logout")
def logout(response: Response):
    auth_service.clear_auth_cookies(response)
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)


@router.put("/profile", response_model=UserResponse)
def update_profile(
    payload: UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = auth_service.update_profile(db, current_user, payload)
    return UserResponse.model_validate(user)


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    auth_service.change_password(db, current_user, payload)
    return {"message": "Password changed successfully."}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    return auth_service.create_password_reset_token(db, payload.email)


@router.post("/validate-reset-token")
def validate_reset_token(token: str, db: Session = Depends(get_db)):
    auth_service.validate_reset_token(db, token)
    return {"valid": True}


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    auth_service.reset_password(db, payload)
    return {"message": "Password has been reset successfully. You may now log in."}
