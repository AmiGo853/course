import os
from datetime import datetime, timedelta, timezone
from typing import Annotated
import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from .db import database
from .models import User
from .schemas import Login, Profile, Register

router = APIRouter(prefix="/api")
DB = Annotated[Session, Depends(database)]
hasher = PasswordHash.recommended()
secret = os.environ["JWT_SECRET"]
if len(secret) < 32:
    raise RuntimeError("JWT_SECRET должен содержать минимум 32 символа")
bearer = HTTPBearer(auto_error=False)


def current_user(
    db: DB, auth: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]
) -> User:
    denied = HTTPException(
        401, "Для продолжения войдите в аккаунт", headers={"WWW-Authenticate": "Bearer"}
    )
    if not auth:
        raise denied
    try:
        data = jwt.decode(
            auth.credentials,
            secret,
            algorithms=["HS256"],
            options={"require": ["sub", "exp"]},
        )
        user = db.get(User, int(data["sub"]))
    except (jwt.PyJWTError, ValueError, TypeError):
        raise denied
    if not user:
        raise denied
    return user


Member = Annotated[User, Depends(current_user)]


def profile(user: User) -> dict:
    return {"id": user.id, "name": user.name, "email": user.email, "bio": user.bio}


def token(user: User) -> dict:
    expiry = datetime.now(timezone.utc) + timedelta(days=1)
    return {
        "access_token": jwt.encode(
            {"sub": str(user.id), "exp": expiry}, secret, algorithm="HS256"
        ),
        "token_type": "bearer",
        "user": profile(user),
    }


@router.post("/auth/register", status_code=201)
def register(data: Register, db: DB) -> dict:
    name = data.name.strip()
    if len(name) < 2:
        raise HTTPException(422, "Введите имя длиной от двух символов")
    user = User(
        name=name,
        email=str(data.email).lower(),
        password_hash=hasher.hash(data.password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Аккаунт с такой почтой уже существует")
    return token(user)


@router.post("/auth/login")
def login(data: Login, db: DB) -> dict:
    user = db.scalar(select(User).where(User.email == str(data.email).lower()))
    if not user or not hasher.verify(data.password, user.password_hash):
        raise HTTPException(401, "Неверная почта или пароль")
    return token(user)


@router.get("/me")
def read_me(user: Member) -> dict:
    return profile(user)


@router.patch("/me")
def edit_me(data: Profile, user: Member, db: DB) -> dict:
    user.name, user.bio = data.name, data.bio
    db.commit()
    return profile(user)
