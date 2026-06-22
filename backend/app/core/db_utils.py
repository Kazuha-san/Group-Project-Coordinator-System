from __future__ import annotations

from typing import Any


def maybe_single_data(result: Any) -> Any:
    """Safely pull `.data` out of a maybe_single().execute() result.

    Some Supabase/PostgREST client versions may return None instead of an
    API response object when no row is found. In that case, treat the result
    as "no row found" rather than crashing on `.data` access.
    """
    return result.data if result is not None else None
