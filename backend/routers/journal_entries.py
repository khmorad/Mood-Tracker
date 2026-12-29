import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException

from ..middleware.auth import get_current_user_dependency
from ..schemas.journal_schemas import JournalEntryCreate
from ..services.journals_service import journals_service

# Never log what people write here, only ids
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/journal-entries", tags=["journal_entries"])


async def own_entry(
    entry_id: int, current_user: dict = Depends(get_current_user_dependency)
) -> dict:
    """The entry, if it belongs to the logged-in user"""
    try:
        entry = journals_service.get_journal_entry_by_id(entry_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    if not entry or entry["user_id"] != current_user["user_id"]:
        raise HTTPException(status_code=404, detail="Journal entry not found")
    return entry


def entry_fields(entry: JournalEntryCreate, user_id: str) -> dict:
    return {
        "user_id": user_id,
        "entry_text": entry.entry_text,
        "AI_response": entry.AI_response or "",
        "journal_date": entry.journal_date,
        "episode_flag": entry.episode_flag or 0,
    }


@router.get("/", response_model=List[dict])
async def get_journal_entries(
    current_user: dict = Depends(get_current_user_dependency),
):
    """All journal entries of the logged-in user"""
    try:
        return journals_service.get_journal_entries_by_user(current_user["user_id"])
    except Exception as e:
        logger.error({"event": "journal_list_error"})
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/", response_model=dict)
async def create_journal_entry(
    entry: JournalEntryCreate,
    current_user: dict = Depends(get_current_user_dependency),
):
    """Create a journal entry for the logged-in user"""
    data = entry_fields(entry, current_user["user_id"])
    try:
        created_entry = journals_service.create_journal_entry(data)
    except Exception as e:
        logger.error({"event": "journal_create_error"})
        raise HTTPException(status_code=500, detail=str(e))
    logger.info({"event": "journal_created", "entry_id": created_entry.get("entry_id")})
    return {**data, "entry_id": created_entry.get("entry_id")}


@router.get("/{entry_id}", response_model=dict)
async def get_journal_entry(entry: dict = Depends(own_entry)):
    return entry


@router.put("/{entry_id}", response_model=dict)
async def update_journal_entry(
    entry_id: int, entry_update: JournalEntryCreate, entry: dict = Depends(own_entry)
):
    try:
        journals_service.update_journal_entry(
            entry_id, entry_fields(entry_update, entry["user_id"])
        )
        return {"message": "Journal entry updated successfully"}
    except Exception as e:
        logger.error({"event": "journal_update_error", "entry_id": entry_id})
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{entry_id}", dependencies=[Depends(own_entry)])
async def delete_journal_entry(entry_id: int):
    try:
        journals_service.delete_journal_entry(entry_id)
        return {"message": "Journal entry deleted successfully"}
    except Exception as e:
        logger.error({"event": "journal_delete_error", "entry_id": entry_id})
        raise HTTPException(status_code=500, detail=str(e))
