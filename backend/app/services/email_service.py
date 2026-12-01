import os
import html
import logging
import smtplib
import ssl
from email.message import EmailMessage
from typing import List, Tuple
import requests

logger = logging.getLogger(__name__)

# Four CineMatch developers listed on the Contact Us page
DEFAULT_DEVELOPER_EMAILS = [
    "shreyasomwanshi2507@gmail.com",
    "vaishnavimundhe48@gmail.com",
    "dikshadhanve4@gmail.com",
    "Shreyalkhasre@gmail.com",
]


class EmailDeliveryError(Exception):
    """Raised when an email provider fails or is not configured."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def get_developer_recipients() -> List[str]:
    """Return configured developer recipient email addresses."""
    raw = os.getenv("CONTACT_RECIPIENT_EMAILS", "").strip()
    if raw:
        emails = [e.strip() for e in raw.split(",") if e.strip()]
        if emails:
            return emails
    return list(DEFAULT_DEVELOPER_EMAILS)


def _build_html_body(name: str, sender_email: str, subject: str, message: str) -> str:
    safe_name = html.escape(name)
    safe_email = html.escape(sender_email)
    safe_subject = html.escape(subject)
    safe_message = html.escape(message).replace("\n", "<br>")

    return f"""
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 640px; margin: 0 auto; background-color: #0a0b0e; color: #ffffff; border: 1px solid #262936; border-radius: 10px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #e50914, #8a2be2); padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 20px; color: #ffffff;">CineMatch Contact Inquiry</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: rgba(255,255,255,0.85);">New message submitted via CineMatch Contact Us Portal</p>
      </div>
      <div style="padding: 24px; background-color: #12141c;">
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px;">
          <tr>
            <td style="padding: 6px 0; color: #94a3b8; width: 110px; font-size: 13px;"><strong>From Name:</strong></td>
            <td style="padding: 6px 0; color: #ffffff; font-size: 14px;">{safe_name}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #94a3b8; font-size: 13px;"><strong>Reply-To:</strong></td>
            <td style="padding: 6px 0; color: #f5c518; font-size: 14px;"><a href="mailto:{safe_email}" style="color: #f5c518;">{safe_email}</a></td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #94a3b8; font-size: 13px;"><strong>Subject:</strong></td>
            <td style="padding: 6px 0; color: #ffffff; font-size: 14px;">{safe_subject}</td>
          </tr>
        </table>
        <div style="background-color: #0a0b0e; border: 1px solid #262936; border-radius: 8px; padding: 16px; color: #e2e8f0; font-size: 14px; line-height: 1.6;">
          {safe_message}
        </div>
        <p style="margin-top: 18px; font-size: 12px; color: #64748b;">
          Tip: Click <strong>Reply</strong> in your email client to respond directly to {safe_name} ({safe_email}).
        </p>
      </div>
    </div>
    """.strip()


def _send_via_resend(
    name: str,
    sender_email: str,
    subject: str,
    message: str,
    recipients: List[str],
) -> Tuple[str, str]:
    api_key = os.getenv("RESEND_API_KEY", "").strip()
    from_email = os.getenv("CONTACT_FROM_EMAIL", "").strip() or "CineMatch <onboarding@resend.dev>"

    payload = {
        "from": from_email,
        "to": recipients,
        "reply_to": f"{name} <{sender_email}>",
        "subject": f"[CineMatch Contact] {subject}",
        "html": _build_html_body(name, sender_email, subject, message),
        "text": (
            f"New CineMatch Contact Inquiry\n\n"
            f"From: {name} <{sender_email}>\n"
            f"Subject: {subject}\n\n"
            f"Message:\n{message}\n"
        ),
    }

    try:
        resp = requests.post(
            "https://api.resend.com/emails",
            json=payload,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            timeout=15,
        )
    except requests.RequestException as exc:
        logger.error("Resend HTTP request failed: %s", exc.__class__.__name__)
        raise EmailDeliveryError(
            "Could not reach the email delivery service. Please try again later.",
            status_code=502,
        )

    if resp.status_code not in (200, 201, 202):
        # Log sanitized error message without exposing API keys
        try:
            err_detail = resp.json().get("message") or resp.text[:200]
        except Exception:
            err_detail = f"HTTP {resp.status_code}"
        logger.error("Resend API rejected email delivery (%s): %s", resp.status_code, err_detail)
        raise EmailDeliveryError(
            f"Email provider rejected the delivery request ({resp.status_code}).",
            status_code=502,
        )

    resp_json = resp.json() if resp.content else {}
    provider_id = resp_json.get("id", "accepted")
    return "resend", str(provider_id)


def _send_via_smtp(
    name: str,
    sender_email: str,
    subject: str,
    message: str,
    recipients: List[str],
) -> Tuple[str, str]:
    smtp_host = os.getenv("SMTP_HOST", "").strip()
    smtp_port = int(os.getenv("SMTP_PORT", "587").strip() or "587")
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_password = os.getenv("SMTP_PASSWORD", "").strip()
    use_ssl = os.getenv("SMTP_USE_SSL", "0").strip().lower() in ("1", "true", "yes")
    use_tls = os.getenv("SMTP_USE_TLS", "1").strip().lower() in ("1", "true", "yes")
    from_email = os.getenv("CONTACT_FROM_EMAIL", "").strip() or smtp_user

    msg = EmailMessage()
    msg["Subject"] = f"[CineMatch Contact] {subject}"
    msg["From"] = f"CineMatch Contact <{from_email}>" if "<" not in from_email else from_email
    msg["To"] = ", ".join(recipients)
    msg["Reply-To"] = f"{name} <{sender_email}>"

    text_body = (
        f"New CineMatch Contact Inquiry\n\n"
        f"From: {name} <{sender_email}>\n"
        f"Subject: {subject}\n\n"
        f"Message:\n{message}\n"
    )
    msg.set_content(text_body)
    msg.add_alternative(_build_html_body(name, sender_email, subject, message), subtype="html")

    context = ssl.create_default_context()
    try:
        if use_ssl or smtp_port == 465:
            with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15, context=context) as server:
                if smtp_user and smtp_password:
                    server.login(smtp_user, smtp_password)
                refused = server.send_message(msg, to_addrs=recipients)
        else:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                server.ehlo()
                if use_tls:
                    server.starttls(context=context)
                    server.ehlo()
                if smtp_user and smtp_password:
                    server.login(smtp_user, smtp_password)
                refused = server.send_message(msg, to_addrs=recipients)

        if refused and len(refused) == len(recipients):
            logger.error("SMTP refused all recipient addresses: %s", list(refused.keys()))
            raise EmailDeliveryError("SMTP server refused recipient addresses.", status_code=502)

        return "smtp", "accepted"
    except EmailDeliveryError:
        raise
    except smtplib.SMTPAuthenticationError:
        logger.error("SMTP authentication failed for configured user.")
        raise EmailDeliveryError(
            "Email server authentication failed. Please check SMTP credentials.",
            status_code=502,
        )
    except (smtplib.SMTPException, OSError, TimeoutError) as exc:
        logger.error("SMTP delivery error (%s): %s", exc.__class__.__name__, str(exc)[:200])
        raise EmailDeliveryError(
            "Failed to send email via SMTP server. Please try again later.",
            status_code=502,
        )


class EmailService:
    @staticmethod
    def is_configured() -> bool:
        has_resend = bool(os.getenv("RESEND_API_KEY", "").strip())
        has_smtp = bool(
            os.getenv("SMTP_HOST", "").strip()
            and os.getenv("SMTP_USER", "").strip()
            and os.getenv("SMTP_PASSWORD", "").strip()
        )
        return has_resend or has_smtp

    @staticmethod
    def send_contact_email(name: str, sender_email: str, subject: str, message: str) -> dict:
        """
        Send a real email to all configured CineMatch developers with Reply-To set to sender_email.
        Raises EmailDeliveryError if no provider is configured or if delivery fails.
        """
        recipients = get_developer_recipients()

        has_resend = bool(os.getenv("RESEND_API_KEY", "").strip())
        has_smtp = bool(
            os.getenv("SMTP_HOST", "").strip()
            and os.getenv("SMTP_USER", "").strip()
            and os.getenv("SMTP_PASSWORD", "").strip()
        )

        if has_resend:
            provider, msg_id = _send_via_resend(name, sender_email, subject, message, recipients)
            return {
                "provider": provider,
                "message_id": msg_id,
                "recipients_count": len(recipients),
            }

        if has_smtp:
            provider, msg_id = _send_via_smtp(name, sender_email, subject, message, recipients)
            return {
                "provider": provider,
                "message_id": msg_id,
                "recipients_count": len(recipients),
            }

        logger.error(
            "Contact form submission failed: neither RESEND_API_KEY nor SMTP credentials are configured."
        )
        raise EmailDeliveryError(
            "Email delivery service is not configured on the server. "
            "Set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASSWORD in environment variables.",
            status_code=503,
        )
