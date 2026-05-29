import json
import logging
from typing import Optional

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, DocumentPage
from app.websocket_manager import manager

logger = logging.getLogger(__name__)

router = APIRouter()


@router.websocket("/ws/proofreading/{page_id}")
async def websocket_proofreading(
    websocket: WebSocket,
    page_id: int,
    user_id: int = Query(...),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        await websocket.close(code=4001, reason="用户不存在")
        return

    page = db.query(DocumentPage).filter(DocumentPage.id == page_id).first()
    if not page:
        await websocket.close(code=4002, reason="页面不存在")
        return

    await manager.connect(
        websocket=websocket,
        page_id=page_id,
        user_id=user.id,
        username=user.username,
        color=user.color,
        nickname=user.nickname or user.username
    )

    try:
        while True:
            data = await websocket.receive_json()

            message_type = data.get("type", "")
            message_data = data.get("data", {})

            if message_type == "cursor_update":
                position = message_data.get("position", 0)
                await manager.broadcast_cursor_position(
                    page_id=page_id,
                    user_id=user.id,
                    position=position
                )

            elif message_type == "text_update":
                char_index = message_data.get("char_index")
                new_char = message_data.get("new_char")

                if char_index is not None and new_char is not None:
                    text_list = list(page.current_text or "")
                    if 0 <= char_index < len(text_list):
                        old_char = text_list[char_index]
                        text_list[char_index] = new_char
                        page.current_text = "".join(text_list)
                        db.commit()

                    await manager.broadcast_text_update(
                        page_id=page_id,
                        user_id=user.id,
                        char_index=char_index,
                        new_char=new_char,
                        username=user.username,
                        nickname=user.nickname or user.username
                    )

            elif message_type == "punctuation_update":
                char_index = message_data.get("char_index")
                punctuation = message_data.get("punctuation")
                position = message_data.get("position", "after")

                if char_index is not None:
                    page.punctuation = page.punctuation or []

                    existing = None
                    for p in page.punctuation:
                        if p["char_index"] == char_index and p["position"] == position:
                            existing = p
                            break

                    if existing:
                        if punctuation:
                            existing["punctuation"] = punctuation
                        else:
                            page.punctuation = [
                                p for p in page.punctuation
                                if not (p["char_index"] == char_index and p["position"] == position)
                            ]
                    elif punctuation:
                        page.punctuation.append({
                            "char_index": char_index,
                            "position": position,
                            "punctuation": punctuation
                        })

                    page.punctuation = sorted(
                        page.punctuation,
                        key=lambda x: (x["char_index"], 0 if x["position"] == "before" else 1)
                    )
                    db.commit()

                    await manager.broadcast_punctuation_update(
                        page_id=page_id,
                        user_id=user.id,
                        char_index=char_index,
                        punctuation=punctuation,
                        position=position,
                        username=user.username,
                        nickname=user.nickname or user.username
                    )

            elif message_type == "ping":
                await manager._send_to_user(websocket, {
                    "type": "pong",
                    "data": {"timestamp": data.get("timestamp")}
                })

    except WebSocketDisconnect:
        logger.info(f"用户 {user.id} 断开连接")
    except Exception as e:
        logger.error(f"WebSocket错误: {e}")
    finally:
        await manager.disconnect(page_id=page_id, user_id=user.id)
