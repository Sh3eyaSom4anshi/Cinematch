import re
import time
import hashlib
import logging
from flask import Blueprint, request, jsonify
from app.services.email_service import EmailService, EmailDeliveryError, get_developer_recipients

logger = logging.getLogger(__name__)

contact_bp = Blueprint("contact", __name__, url_prefix="/api/contact")

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")

# In-memory short-window duplicate submission guard: hash -> timestamp
_recent_submissions = {}
_DUPLICATE_WINDOW_SECONDS = 60


def _clean_single_line(val: str) -> str:
    """Strip CR/LF characters to prevent email header injection."""
    return re.sub(r"[\r\n]+", " ", str(val or "")).strip()


def _prune_submissions(now: float) -> None:
    expired = [k for k, ts in _recent_submissions.items() if (now - ts) > _DUPLICATE_WINDOW_SECONDS]
    for k in expired:
        _recent_submissions.pop(k, None)


@contact_bp.route("/status", methods=["GET"])
def contact_status():
    """Report whether backend email delivery is configured (without leaking credentials)."""
    return jsonify({
        "email_configured": EmailService.is_configured(),
        "recipients_count": len(get_developer_recipients()),
    }), 200


@contact_bp.route("", methods=["POST"])
def submit_contact():
    data = request.get_json(silent=True) or {}

    name = _clean_single_line(data.get("name", ""))
    email = _clean_single_line(data.get("email", "")).lower()
    subject = _clean_single_line(data.get("subject", ""))
    message = str(data.get("message", "") or "").strip()

    if not name or len(name) < 2 or len(name) > 120:
        return jsonify({"error": "Please enter your full name (2 to 120 characters)."}), 400

    if not email or not EMAIL_REGEX.match(email):
        return jsonify({"error": "Please provide a valid email address."}), 400

    if not subject or len(subject) < 3 or len(subject) > 200:
        return jsonify({"error": "Please provide a subject (3 to 200 characters)."}), 400

    if not message or len(message) < 10 or len(message) > 5000:
        return jsonify({"error": "Please enter a message between 10 and 5000 characters."}), 400

    # Prevent rapid duplicate submissions
    now = time.time()
    _prune_submissions(now)
    fingerprint = hashlib.sha256(f"{email}|{subject}|{message}".encode("utf-8")).hexdigest()
    last_ts = _recent_submissions.get(fingerprint)
    if last_ts is not None and (now - last_ts) < _DUPLICATE_WINDOW_SECONDS:
        return jsonify({
            "error": "Your message was already submitted moments ago. Please wait a minute before sending again."
        }), 429

    try:
        delivery = EmailService.send_contact_email(
            name=name,
            sender_email=email,
            subject=subject,
            message=message,
        )
        _recent_submissions[fingerprint] = now
        return jsonify({
            "message": "Your message has been delivered to the CineMatch developer team.",
            "provider": delivery["provider"],
            "recipients_count": delivery["recipients_count"],
        }), 200
    except EmailDeliveryError as exc:
        return jsonify({"error": exc.message}), exc.status_code
    except Exception as exc:
        logger.error("Unexpected error in contact submission: %s", exc.__class__.__name__)
        return jsonify({
            "error": "An unexpected error occurred while sending your message. Please try again later."
        }), 500
