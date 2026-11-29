import hashlib

from slowapi import Limiter
from slowapi.util import get_remote_address


def rate_limit_key(request):
    authorization = request.headers.get("authorization", "")
    scheme, separator, token = authorization.partition(" ")
    if separator and scheme.lower() == "bearer" and token:
        token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        return f"user-token:{token_hash}"
    return get_remote_address(request)


limiter = Limiter(
    key_func=rate_limit_key,
    default_limits=["240/minute"],
)
