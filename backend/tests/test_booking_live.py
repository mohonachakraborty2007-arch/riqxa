"""Real concurrency test against your Supabase database.

Skipped by default. Run it on purpose with:
    $env:RIQXA_LIVE_TESTS = "1"; python -m pytest tests/test_booking_live.py -v

It books the LAST open slot twice at the same moment, expects exactly one winner,
then puts the database back the way it found it.
"""

import os
import threading
from datetime import datetime, timezone

import pytest

from app.db import get_db

pytestmark = pytest.mark.skipif(
    os.getenv("RIQXA_LIVE_TESTS") != "1",
    reason="set RIQXA_LIVE_TESTS=1 to run this against the real database",
)


def test_two_simultaneous_bookings_for_one_slot_only_one_wins():
    db = get_db()
    slot = (
        db.table("slots")
        .select("id")
        .eq("is_booked", False)
        .gt("starts_at", datetime.now(timezone.utc).isoformat())
        .order("starts_at", desc=True)
        .limit(1)
        .execute()
        .data[0]
    )
    slot_id = slot["id"]
    conversation_ids = [db.table("conversations").insert({"mode": "text"}).execute().data[0]["id"] for _ in range(2)]

    outcomes = []
    gate = threading.Barrier(2)

    def attempt(conversation_id, label):
        gate.wait()  # both threads fire together
        try:
            get_db().rpc(
                "book_slot",
                {
                    "p_slot_id": slot_id,
                    "p_conversation_id": conversation_id,
                    "p_name": f"Race Test {label}",
                    "p_contact": "race@example.com",
                },
            ).execute()
            outcomes.append(("won", ""))
        except Exception as exc:
            outcomes.append(("lost", str(exc)))

    try:
        threads = [threading.Thread(target=attempt, args=(cid, i)) for i, cid in enumerate(conversation_ids)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()

        winners = [o for o in outcomes if o[0] == "won"]
        losers = [o for o in outcomes if o[0] == "lost"]
        assert len(winners) == 1, outcomes
        assert len(losers) == 1 and "SLOT_UNAVAILABLE" in losers[0][1], outcomes
        booked = db.table("appointments").select("id", count="exact").eq("slot_id", slot_id).execute()
        assert booked.count == 1
    finally:
        db.table("appointments").delete().eq("slot_id", slot_id).execute()
        db.table("slots").update({"is_booked": False}).eq("id", slot_id).execute()
        for cid in conversation_ids:
            db.table("conversations").delete().eq("id", cid).execute()
