from typing import Optional

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from ..services.users_service import users_service
from ..utils.jwt_utils import get_current_user

security = HTTPBearer(auto_error=False)


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status_code=401, detail=detail, headers={"WWW-Authenticate": "Bearer"}
    )


async def get_current_user_dependency(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> dict:
    """The logged-in user with their latest profile, or a 401."""
    if not credentials:
        raise _unauthorized("Missing authentication token")

    payload = get_current_user(credentials.credentials)
    if not payload or not payload.get("user_id"):
        raise _unauthorized("Invalid authentication credentials")

    user = users_service.get_user_by_id(payload["user_id"])
    if not user:
        raise _unauthorized("User not found")

    user_dict = dict(user)
    user_dict.pop("password", None)
    if not user_dict.get("subscription_tier"):
        user_dict["subscription_tier"] = "Free"
    return user_dict


async def require_own_id(
    user_id: str, current_user: dict = Depends(get_current_user_dependency)
) -> str:
    """For paths with a user_id: people can only reach their own data."""
    if user_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not allowed")
    return user_id
