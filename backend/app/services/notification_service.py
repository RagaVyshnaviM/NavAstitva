import logging
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session
from backend.app.models.models import Notification

logger = logging.getLogger("navastitva.notification")

def send_notification(
    db: Session,
    user_id: str,
    title: str,
    message: str,
    notification_type: str,
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    action_url: Optional[str] = None
) -> Notification:
    try:
        notification = Notification(
            user_id=user_id,
            title=title,
            message=message,
            notification_type=notification_type,
            entity_type=entity_type,
            entity_id=entity_id,
            is_read=False,
            action_url=action_url,
            created_at=datetime.utcnow()
        )
        db.add(notification)
        db.commit()
        db.refresh(notification)
        logger.info(f"[NOTIFICATION] Sent to {user_id}: {title}")
        return notification
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to create notification: {e}")
        return None
