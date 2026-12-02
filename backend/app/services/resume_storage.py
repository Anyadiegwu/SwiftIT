import asyncio
from pathlib import Path
from typing import Protocol
from uuid import UUID, uuid4


class ResumeStorage(Protocol):
    async def save(self, user_id: UUID, extension: str, data: bytes) -> str: ...

    async def delete(self, storage_key: str) -> None: ...


class LocalResumeStorage:
    def __init__(self, root: Path) -> None:
        self._root = root

    async def save(self, user_id: UUID, extension: str, data: bytes) -> str:
        storage_key = f"{user_id}/{uuid4().hex}{extension}"
        target = self._root / storage_key
        await asyncio.to_thread(self._write, target, data)
        return storage_key

    async def delete(self, storage_key: str) -> None:
        target = self._root / storage_key
        await asyncio.to_thread(target.unlink, missing_ok=True)

    @staticmethod
    def _write(target: Path, data: bytes) -> None:
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
