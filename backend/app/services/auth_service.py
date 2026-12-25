from datetime import timedelta
from fastapi import HTTPException, Response, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import utcnow
from app.models.folder import Folder
from app.models.password_reset import PasswordResetToken
from app.models.user import User
from app.schemas.user import (
    ChangePasswordRequest,
    ResetPasswordRequest,
    UserLogin,
    UserProfileUpdate,
    UserRegister,
)
from app.utils.security import (
    create_access_token,
    create_refresh_token,
    generate_csrf_token,
    generate_reset_token,
    hash_password,
    hash_reset_token,
    verify_password,
)
from app.utils.validators import validate_password_strength

settings = get_settings()

AVATAR_COLORS = ["#6366f1", "#7c3aed", "#2563eb", "#0d9488", "#d97706", "#e11d48"]


def _seed_starter_workspaces(db: Session, user_id: int) -> None:
    """Create customizable starter folder hierarchy for Academics and Placement."""
    # Academics workspace
    academics_roots = [
        ("Semester 1", "slate"),
        ("Semester 2", "slate"),
        ("Semester 3", "blue"),
        ("Semester 4", "blue"),
        ("Semester 5", "violet"),
        ("Semester 6", "indigo"),
        ("Semester 7", "indigo"),
        ("Semester 8", "emerald"),
        ("Important Documents", "amber"),
    ]
    sem5_folder = None
    for name, color in academics_roots:
        folder = Folder(
            user_id=user_id,
            workspace="academics",
            name=name,
            parent_folder_id=None,
            color=color,
        )
        db.add(folder)
        db.flush()
        if name == "Semester 5":
            sem5_folder = folder

    if sem5_folder is not None:
        ml_folder = Folder(
            user_id=user_id,
            workspace="academics",
            name="Machine Learning",
            parent_folder_id=sem5_folder.id,
            color="violet",
        )
        db.add(ml_folder)
        db.flush()
        for sub in ["Class Notes", "Important Questions", "Assignments", "PDFs"]:
            db.add(
                Folder(
                    user_id=user_id,
                    workspace="academics",
                    name=sub,
                    parent_folder_id=ml_folder.id,
                    color="indigo",
                )
            )
        for subj in ["DBMS", "Computer Networks", "Operating Systems"]:
            db.add(
                Folder(
                    user_id=user_id,
                    workspace="academics",
                    name=subj,
                    parent_folder_id=sem5_folder.id,
                    color="blue",
                )
            )

    # Placement workspace
    placement_tree: dict[str, tuple[str, list[str]]] = {
        "DSA": (
            "violet",
            [
                "Arrays",
                "Strings",
                "Linked Lists",
                "Stacks and Queues",
                "Trees",
                "Graphs",
                "Dynamic Programming",
            ],
        ),
        "Programming Languages": ("blue", ["C++", "Python", "JavaScript"]),
        "Core Computer Science": (
            "indigo",
            ["DBMS", "Operating Systems", "Computer Networks", "OOPs"],
        ),
        "Aptitude": ("amber", []),
        "Interview Preparation": ("emerald", []),
        "Company Preparation": ("rose", []),
        "Resume": ("blue", []),
        "Certificates": ("amber", []),
        "Projects": ("violet", []),
    }

    for root_name, (color, children) in placement_tree.items():
        parent = Folder(
            user_id=user_id,
            workspace="placement",
            name=root_name,
            parent_folder_id=None,
            color=color,
        )
        db.add(parent)
        db.flush()
        for child_name in children:
            db.add(
                Folder(
                    user_id=user_id,
                    workspace="placement",
                    name=child_name,
                    parent_folder_id=parent.id,
                    color=color,
                )
            )


def set_auth_cookies(
    response: Response, user_id: int, remember_me: bool = False
) -> tuple[str, str]:
    access_token = create_access_token(user_id)
    refresh_token = create_refresh_token(user_id, remember_me=remember_me)
    csrf_token = generate_csrf_token()

    access_max_age = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    refresh_max_age = (
        settings.REMEMBER_ME_REFRESH_DAYS * 86400
        if remember_me
        else settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400
    )

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=access_max_age,
        path="/",
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=refresh_max_age if remember_me else None,
        path="/api/auth",
    )
    response.set_cookie(
        key="csrf_token",
        value=csrf_token,
        httponly=False,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=refresh_max_age,
        path="/",
    )
    return access_token, csrf_token


def clear_auth_cookies(response: Response) -> None:
    response.delete_cookie(key="access_token", path="/")
    response.delete_cookie(key="refresh_token", path="/api/auth")
    response.delete_cookie(key="csrf_token", path="/")


def register_user(db: Session, payload: UserRegister) -> User:
    if payload.password != payload.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password and confirmation password do not match.",
        )

    validate_password_strength(payload.password)

    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    color = AVATAR_COLORS[len(normalized_email) % len(AVATAR_COLORS)]
    user = User(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        avatar_color=color,
    )
    db.add(user)
    db.flush()
    _seed_starter_workspaces(db, user.id)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, payload: UserLogin) -> User:
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email address or password.",
        )
    return user


def update_profile(db: Session, user: User, payload: UserProfileUpdate) -> User:
    user.full_name = payload.full_name.strip()
    if payload.avatar_color:
        user.avatar_color = payload.avatar_color.strip()
    db.commit()
    db.refresh(user)
    return user


def change_password(db: Session, user: User, payload: ChangePasswordRequest) -> None:
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    if payload.new_password != payload.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password and confirmation do not match.",
        )
    validate_password_strength(payload.new_password)
    user.password_hash = hash_password(payload.new_password)
    db.commit()


def create_password_reset_token(db: Session, email: str) -> dict:
    normalized_email = email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user:
        return {
            "message": "If an account exists for that email, reset instructions are prepared. Note: No email provider is configured in this local environment.",
            "email_delivery_configured": False,
            "reset_token": None,
        }

    # Invalidate any prior unused reset tokens for this user
    now = utcnow()
    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.used_at.is_(None),
    ).update({"used_at": now})

    raw_token = generate_reset_token()
    token_entry = PasswordResetToken(
        user_id=user.id,
        token_hash=hash_reset_token(raw_token),
        expires_at=now + timedelta(minutes=settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES),
    )
    db.add(token_entry)
    db.commit()

    return {
        "message": "Password reset token generated. No external email provider is configured, so use the token below directly to reset your password.",
        "email_delivery_configured": False,
        "reset_token": raw_token,
        "expires_in_minutes": settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES,
    }


def validate_reset_token(db: Session, token: str) -> PasswordResetToken:
    token_hash = hash_reset_token(token.strip())
    entry = (
        db.query(PasswordResetToken)
        .filter(PasswordResetToken.token_hash == token_hash)
        .first()
    )
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid password reset token.",
        )
    if entry.used_at is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset token has already been used.",
        )
    if entry.expires_at < utcnow():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset token has expired.",
        )
    return entry


def reset_password(db: Session, payload: ResetPasswordRequest) -> None:
    if payload.new_password != payload.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password and confirmation do not match.",
        )
    validate_password_strength(payload.new_password)
    entry = validate_reset_token(db, payload.token)

    user = db.query(User).filter(User.id == entry.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    now = utcnow()
    user.password_hash = hash_password(payload.new_password)
    entry.used_at = now
    db.commit()
