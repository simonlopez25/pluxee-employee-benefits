from __future__ import annotations


def error_not_found(description: str, message: str) -> dict:
    return {
        "description": description,
        "content": {
            "application/json": {
                "example": {"error": {"code": "not_found", "message": message}}
            }
        },
    }


def error_conflict(description: str, message: str) -> dict:
    return {
        "description": description,
        "content": {
            "application/json": {
                "example": {"error": {"code": "conflict", "message": message}}
            }
        },
    }


def error_validation(
    *,
    loc: list[str],
    msg: str,
    error_type: str = "value_error",
    description: str = "422 - Datos no válidos",
) -> dict:
    return {
        "description": description,
        "content": {
            "application/json": {
                "example": {
                    "detail": [
                        {
                            "type": error_type,
                            "loc": loc,
                            "msg": msg,
                        }
                    ]
                }
            }
        },
    }
