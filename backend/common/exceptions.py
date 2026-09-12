"""
Shared exception types and a DRF exception handler that returns a
consistent error envelope for every endpoint:

    {"error": {"code": "not_found", "message": "..."}}
"""
from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.views import exception_handler as drf_exception_handler


class ServiceError(APIException):
    """Raised from a services.py layer when a business rule is violated."""

    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "A service error occurred."
    default_code = "service_error"


class InsufficientCreditsError(ServiceError):
    status_code = status.HTTP_402_PAYMENT_REQUIRED
    default_detail = "Not enough credits to complete this action."
    default_code = "insufficient_credits"


class GenerationFailedError(ServiceError):
    status_code = status.HTTP_502_BAD_GATEWAY
    default_detail = "The AI generation failed. Your credits were refunded."
    default_code = "generation_failed"


class PaymentVerificationError(ServiceError):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "Payment verification failed."
    default_code = "payment_verification_failed"


class PaymentProviderError(ServiceError):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = "Payment provider is currently unavailable."
    default_code = "payment_provider_unavailable"


class PermissionDeniedError(ServiceError):
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = "You do not have permission to perform this action."
    default_code = "permission_denied"


class NotFoundError(ServiceError):
    status_code = status.HTTP_404_NOT_FOUND
    default_detail = "Resource not found."
    default_code = "not_found"


def custom_exception_handler(exc, context):
    response = drf_exception_handler(exc, context)

    if response is None:
        return None

    code = getattr(exc, "default_code", "error")
    detail = response.data

    response.data = {
        "error": {
            "code": code,
            "message": detail if isinstance(detail, str) else detail,
        }
    }
    return response
