from fastapi import APIRouter

from app.api.deps import CurrentUserDep
from app.models import User
from app.schemas.user import UserOut

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserOut)
async def read_current_user(user: CurrentUserDep) -> User:
    return user
