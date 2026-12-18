"""Domain events emitted by Identity aggregate."""
from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any, Dict


@dataclass(frozen=True)
class UserRegistered:
    """Emitted when a new user registers on the platform."""
    user_id: str
    mobile: str
    role: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class UserVerified:
    """Emitted when a user successfully verifies their phone via OTP."""
    user_id: str
    mobile: str
    role: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class UserLoggedIn:
    """Emitted when a user successfully authenticates."""
    user_id: str
    mobile: str
    session_id: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)
