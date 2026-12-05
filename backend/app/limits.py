from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

CREATE_LIMIT = "10/minute"
MESSAGE_LIMIT = "20/minute"
READ_LIMIT = "60/minute"
