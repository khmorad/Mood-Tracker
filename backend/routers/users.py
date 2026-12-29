from typing import List

from fastapi import APIRouter, Depends, HTTPException

from ..middleware.auth import get_current_user_dependency, require_own_id
from ..schemas.user_schemas import UserUpdate
from ..services.users_service import users_service
from .account import update_account_profile

router = APIRouter(prefix="/users", tags=["users"])

# New accounts are made in auth.py (/users/register), which hashes the password.


@router.get("/", response_model=List[dict])
async def get_users(current_user: dict = Depends(get_current_user_dependency)):
    """The logged-in user, as a list"""
    return [current_user]


@router.get("/{user_id}", response_model=dict, dependencies=[Depends(require_own_id)])
async def get_user(
    user_id: str, current_user: dict = Depends(get_current_user_dependency)
):
    return current_user


@router.put("/{user_id}", response_model=dict, dependencies=[Depends(require_own_id)])
async def update_user(
    user_id: str,
    user_update: UserUpdate,
    current_user: dict = Depends(get_current_user_dependency),
):
    await update_account_profile(user_update, current_user)
    return {"message": "User updated successfully"}


@router.delete("/{user_id}")
async def delete_user(user_id: str = Depends(require_own_id)):
    try:
        users_service.delete_user(user_id)
        return {"message": "User deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
