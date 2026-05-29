import json
from typing import Dict, Optional, Set
from datetime import datetime
import logging

from fastapi import WebSocket, WebSocketDisconnect

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Dict[int, WebSocket]] = {}
        self.user_info: Dict[str, Dict[int, dict]] = {}
        self.last_cursor_positions: Dict[str, Dict[int, int]] = {}

    async def connect(
        self,
        websocket: WebSocket,
        page_id: int,
        user_id: int,
        username: str,
        color: str,
        nickname: str
    ):
        await websocket.accept()
        page_key = str(page_id)

        if page_key not in self.active_connections:
            self.active_connections[page_key] = {}
            self.user_info[page_key] = {}
            self.last_cursor_positions[page_key] = {}

        old_ws = self.active_connections[page_key].get(user_id)
        if old_ws:
            try:
                await old_ws.close(code=1000, reason="New connection established")
            except Exception:
                pass

        self.active_connections[page_key][user_id] = websocket

        last_position = self.last_cursor_positions[page_key].get(user_id, 0)

        self.user_info[page_key][user_id] = {
            "user_id": user_id,
            "username": username,
            "nickname": nickname,
            "color": color,
            "position": last_position
        }

        await self._send_to_page(page_id, {
            "type": "user_joined",
            "data": {
                "user_id": user_id,
                "username": username,
                "nickname": nickname,
                "color": color,
                "position": last_position
            }
        })

        await self._send_to_user(websocket, {
            "type": "connected",
            "data": {
                "page_id": page_id,
                "user_id": user_id,
                "active_users": list(self.user_info[page_key].values()),
                "saved_position": last_position
            }
        })

    async def disconnect(self, page_id: int, user_id: int):
        page_key = str(page_id)
        if page_key in self.active_connections:
            user_data = self.user_info[page_key].get(user_id, {})
            last_position = user_data.get("position", 0)

            if page_key in self.last_cursor_positions:
                self.last_cursor_positions[page_key][user_id] = last_position

            self.active_connections[page_key].pop(user_id, None)
            self.user_info[page_key].pop(user_id, None)

            await self._send_to_page(page_id, {
                "type": "user_left",
                "data": {
                    "user_id": user_id
                }
            })

            if not self.active_connections[page_key]:
                del self.active_connections[page_key]
                del self.user_info[page_key]

    async def broadcast_cursor_position(
        self,
        page_id: int,
        user_id: int,
        position: int
    ):
        page_key = str(page_id)
        if page_key in self.user_info and user_id in self.user_info[page_key]:
            self.user_info[page_key][user_id]["position"] = position
            user_data = self.user_info[page_key][user_id]

            await self._send_to_page(page_id, {
                "type": "cursor_update",
                "data": {
                    "user_id": user_id,
                    "position": position,
                    "color": user_data["color"],
                    "nickname": user_data["nickname"],
                    "username": user_data["username"]
                }
            })

    async def broadcast_text_update(
        self,
        page_id: int,
        user_id: int,
        char_index: int,
        new_char: str,
        username: str,
        nickname: str
    ):
        await self._send_to_page(page_id, {
            "type": "text_update",
            "data": {
                "user_id": user_id,
                "username": username,
                "nickname": nickname,
                "char_index": char_index,
                "new_char": new_char,
                "timestamp": datetime.utcnow().isoformat()
            }
        })

    async def broadcast_punctuation_update(
        self,
        page_id: int,
        user_id: int,
        char_index: int,
        punctuation: Optional[str],
        position: str,
        username: str,
        nickname: str
    ):
        await self._send_to_page(page_id, {
            "type": "punctuation_update",
            "data": {
                "user_id": user_id,
                "username": username,
                "nickname": nickname,
                "char_index": char_index,
                "punctuation": punctuation,
                "position": position,
                "timestamp": datetime.utcnow().isoformat()
            }
        })

    async def broadcast_proofreading(
        self,
        page_id: int,
        proofreading_data: dict
    ):
        await self._send_to_page(page_id, {
            "type": "proofreading_record",
            "data": proofreading_data
        })

    async def _send_to_page(self, page_id: int, message: dict):
        page_key = str(page_id)
        if page_key in self.active_connections:
            for websocket in self.active_connections[page_key].values():
                try:
                    await websocket.send_json(message)
                except Exception as e:
                    logger.error(f"发送消息失败: {e}")

    async def _send_to_page_except_self(
        self,
        page_id: int,
        user_id: int,
        message: dict
    ):
        page_key = str(page_id)
        if page_key in self.active_connections:
            for uid, websocket in self.active_connections[page_key].items():
                if uid != user_id:
                    try:
                        await websocket.send_json(message)
                    except Exception as e:
                        logger.error(f"发送消息失败: {e}")

    async def _send_to_user(self, websocket: WebSocket, message: dict):
        try:
            await websocket.send_json(message)
        except Exception as e:
            logger.error(f"发送消息失败: {e}")

    def get_active_users(self, page_id: int) -> list:
        page_key = str(page_id)
        if page_key in self.user_info:
            return list(self.user_info[page_key].values())
        return []


manager = ConnectionManager()
