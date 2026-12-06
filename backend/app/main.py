from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.errors import register_error_handlers
from app.limits import limiter
from app.routers import admin, conversations, slots

app = FastAPI(title="RIQXA API")
app.state.limiter = limiter

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins_list,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)
app.include_router(slots.router)
app.include_router(conversations.router)
app.include_router(admin.router)


@app.get("/health")
def health():
    return {"status": "ok"}
