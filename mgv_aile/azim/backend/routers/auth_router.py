"""
AZIM — Admin giriş: token döner.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from auth import authenticate_admin, create_access_token

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginBody(BaseModel):
    username: str
    password: str


@router.post("/admin/login")
def admin_login(body: LoginBody):
    user = authenticate_admin(body.username, body.password)
    if not user:
        raise HTTPException(status_code=401, detail="Kullanıcı adı veya şifre hatalı")
    token = create_access_token(data={"sub": str(user["id"]), "username": user["username"]})
    return {"token": str(token), "username": user["username"]}
