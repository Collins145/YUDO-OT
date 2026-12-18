"""M-Pesa Daraja Lipa na M-Pesa Online (STK Push) integration.

Credentials come from environment variables (see settings.py). Until they're
configured, `is_configured` is False and the API returns a clear error instead
of silently failing.
"""
import base64
import json
import logging
from datetime import datetime
from decimal import Decimal
from urllib import request as urlrequest
from urllib.error import URLError

from django.conf import settings
from django.utils import timezone

logger = logging.getLogger(__name__)

TOKEN_CACHE: dict = {"token": "", "expires_at": None}


class MpesaError(Exception):
    """Raised when the Daraja API cannot be reached or rejects a request."""


def is_configured() -> bool:
    return bool(
        settings.MPESA_CONSUMER_KEY
        and settings.MPESA_CONSUMER_SECRET
        and settings.MPESA_SHORTCODE
        and settings.MPESA_PASSKEY
    )


def _base_url() -> str:
    if settings.MPESA_ENVIRONMENT == "production":
        return "https://api.safaricom.co.ke"
    return "https://sandbox.safaricom.co.ke"


def _access_token() -> str:
    """Fetch (and cache) an OAuth token from Daraja."""
    now = timezone.now()
    if TOKEN_CACHE["token"] and TOKEN_CACHE["expires_at"] and now < TOKEN_CACHE["expires_at"]:
        return TOKEN_CACHE["token"]

    creds = f"{settings.MPESA_CONSUMER_KEY}:{settings.MPESA_CONSUMER_SECRET}"
    auth = base64.b64encode(creds.encode()).decode()
    url = f"{_base_url()}/oauth/v1/generate?grant_type=client_credentials"
    req = urlrequest.Request(url, headers={"Authorization": f"Basic {auth}"})
    try:
        with urlrequest.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode())
    except (URLError, json.JSONDecodeError, OSError) as exc:
        logger.warning("M-Pesa token request failed: %s", exc)
        raise MpesaError("Could not reach the M-Pesa service. Try again shortly.") from exc

    TOKEN_CACHE["token"] = data["access_token"]
    # Tokens last ~1 hour; refresh 5 minutes early for safety.
    TOKEN_CACHE["expires_at"] = now + timezone.timedelta(seconds=int(data.get("expires_in", 3600)) - 300)
    return TOKEN_CACHE["token"]


def _normalize_phone(phone: str) -> str:
    """Convert 07XX / +254XX / 254XX formats into the 2547XXXXXXXX Daraja wants."""
    digits = "".join(c for c in phone if c.isdigit())
    if digits.startswith("0"):
        return "254" + digits[1:]
    if digits.startswith("254"):
        return digits
    if len(digits) == 9:  # e.g. 712345678
        return "254" + digits
    raise MpesaError("Enter a valid Safaricom phone number, e.g. 0712 345 678.")


def stk_push(*, phone: str, amount: int, reference: str, description: str) -> dict:
    """Initiate an STK push. Returns {'checkout_request_id', 'merchant_request_id'}."""
    if not is_configured():
        raise MpesaError(
            "M-Pesa is not configured yet. Add MPESA_CONSUMER_KEY, "
            "MPESA_CONSUMER_SECRET, MPESA_SHORTCODE and MPESA_PASSKEY to the backend environment."
        )

    password = base64.b64encode(
        f"{settings.MPESA_SHORTCODE}{settings.MPESA_PASSKEY}".encode()
    ).decode()
    timestamp = datetime.now(tz=timezone.get_current_timezone() or timezone.utc).strftime("%Y%m%d%H%M%S")
    payload = {
        "BusinessShortCode": settings.MPESA_SHORTCODE,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": int(Decimal(amount)),
        "PartyA": _normalize_phone(phone),
        "PartyB": settings.MPESA_SHORTCODE,
        "PhoneNumber": _normalize_phone(phone),
        "CallBackURL": settings.MPESA_CALLBACK_URL or "https://example.com/callback",
        "AccountReference": reference[:12],
        "TransactionDesc": description[:100],
    }
    req = urlrequest.Request(
        f"{_base_url()}/mpesa/stkpush/v1/processrequest",
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Bearer {_access_token()}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urlrequest.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode())
    except (URLError, json.JSONDecodeError, OSError) as exc:
        logger.warning("M-Pesa STK push failed: %s", exc)
        raise MpesaError("Could not reach the M-Pesa service. Try again shortly.") from exc

    if data.get("ResponseCode") != "0":
        raise MpesaError(data.get("CustomerMessage") or "M-Pesa rejected the payment request.")
    return {
        "checkout_request_id": data["CheckoutRequestID"],
        "merchant_request_id": data.get("MerchantRequestID", ""),
    }
