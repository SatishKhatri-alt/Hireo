"""
SSE (Server-Sent Events) — real-time cache invalidation.
When data changes on the backend, we broadcast an event so the frontend
can invalidate its React Query cache and refetch fresh data.
"""
import asyncio
import json
import logging
from typing import AsyncGenerator
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse

logger = logging.getLogger(__name__)

router = APIRouter(tags=["SSE — Real-time Updates"])

# Connected clients
_clients: list[asyncio.Queue] = []


def broadcast_invalidation(query_keys: list[str], message: str = ""):
    """Push a cache invalidation event to all connected SSE clients."""
    event = {"type": "invalidate", "keys": query_keys, "message": message}
    disconnected = []
    for q in _clients:
        try:
            q.put_nowait(event)
        except asyncio.QueueFull:
            disconnected.append(q)
    for q in disconnected:
        _clients.remove(q)


async def _event_stream(request: Request) -> AsyncGenerator[str, None]:
    queue: asyncio.Queue = asyncio.Queue(maxsize=50)
    _clients.append(queue)
    try:
        # Send initial heartbeat
        yield "event: connected\ndata: {}\n\n"
        while True:
            # Check if client disconnected
            if await request.is_disconnected():
                break
            try:
                event = await asyncio.wait_for(queue.get(), timeout=30)
                yield f"event: invalidate\ndata: {json.dumps(event)}\n\n"
            except asyncio.TimeoutError:
                # Send heartbeat to keep connection alive
                yield ": heartbeat\n\n"
    finally:
        if queue in _clients:
            _clients.remove(queue)


@router.get("/events/stream")
async def sse_stream(request: Request):
    """SSE endpoint — frontend connects here to receive real-time cache invalidation events."""
    return StreamingResponse(
        _event_stream(request),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"},
    )
