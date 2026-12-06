import hashlib
import hmac
import secrets
from uuid import UUID

import httpx
from fastapi import Header

from app.config import settings
from app.db import get_db
from app.errors import AppError


def new_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    """Keyed hash: the database never stores the raw token."""
    if not settings.session_secret:
        raise RuntimeError("SESSION_SECRET must be set in backend/.env")
    return hmac.new(settings.session_secret.encode(), token.encode(), hashlib.sha256).hexdigest()


def require_conversation(
    conversation_id: UUID,
    x_session_token: str | None = Header(default=None),
) -> dict:
    """Dependency: returns the conversation row if the X-Session-Token header matches it."""
    if not x_session_token:
        raise AppError(401, "MISSING_TOKEN", "A session token is required.")

    rows = (
        get_db()
        .table("conversations")
        .select("id, mode, outcome, created_at, ended_at, session_token_hash")
        .eq("id", str(conversation_id))
        .limit(1)
        .execute()
        .data
    )
    stored = (rows[0].get("session_token_hash") or "") if rows else ""
    # Same answer for "no such conversation" and "wrong token", so ids cannot be probed.
    if not rows or not hmac.compare_digest(stored, hash_token(x_session_token)):
        raise AppError(403, "INVALID_TOKEN", "That session token is not valid.")
    return rows[0]


# ---------- admin access (Supabase Auth) ----------


def _get_user_email(token: str) -> str | None:
    """Asks Supabase whether this access token is genuine. Raises if Supabase cannot be reached."""
    response = get_db().auth.get_user(token)
    user = getattr(response, "user", None)
    return getattr(user, "email", None)


def require_admin(authorization: str | None = Header(default=None)) -> str:
    """Dependency for /api/admin/*: a valid Supabase login whose email is in ADMIN_EMAILS."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise AppError(401, "MISSING_TOKEN", "Please sign in as an admin.")
    token = authorization[7:].strip()
    if not token:
        raise AppError(401, "MISSING_TOKEN", "Please sign in as an admin.")

    try:
        email = _get_user_email(token)
    except (httpx.HTTPError, OSError):
        raise AppError(503, "AUTH_UNAVAILABLE", "Could not check your sign-in right now. Please try again.")
    except Exception:
        # Supabase answered, and said the token is not valid (bad, expired or forged).
        raise AppError(401, "INVALID_TOKEN", "Your sign-in is not valid. Please sign in again.")

    if not email:
        raise AppError(401, "INVALID_TOKEN", "Your sign-in is not valid. Please sign in again.")
    if email.lower() not in settings.admin_emails_list:
        raise AppError(403, "NOT_ADMIN", "This account is not allowed to use the admin area.")
    return email.lower()
