"""Small helpers to keep success response shapes consistent."""
from rest_framework.response import Response


def success(data=None, status_code=200, **extra):
    payload = data if data is not None else {}
    if extra:
        payload = {"data": data, **extra}
    return Response(payload, status=status_code)


def created(data=None):
    return success(data, status_code=201)


def no_content():
    return Response(status=204)
