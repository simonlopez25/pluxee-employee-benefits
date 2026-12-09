from __future__ import annotations


class AppError(Exception):
    def __init__(
        self,
        message: str,
        status_code: int = 500,
        code: str = "internal_error",
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code


class NotFoundError(AppError):
    def __init__(self, message: str = "resource not found") -> None:
        super().__init__(message, status_code=404, code="not_found")


class ConflictError(AppError):
    def __init__(self, message: str = "resource conflict") -> None:
        super().__init__(message, status_code=409, code="conflict")


class ValidationError(AppError):
    def __init__(self, message: str = "Datos de entrada inválidos") -> None:
        super().__init__(message, status_code=400, code="validation_error")


_VALIDATION_MESSAGES = {
    "missing": "es obligatorio",
    "string_type": "debe ser texto",
    "string_parsing": "debe ser texto",
    "int_type": "debe ser un número entero",
    "int_parsing": "debe ser un número entero",
    "float_type": "debe ser un número",
    "float_parsing": "debe ser un número",
    "bool_type": "debe ser true o false",
    "bool_parsing": "debe ser true o false",
    "list_type": "debe ser una lista",
    "dict_type": "debe ser un objeto",
    "greater_than": "debe ser mayor que {gt}",
    "greater_than_equal": "debe ser mayor o igual que {ge}",
    "less_than": "debe ser menor que {lt}",
    "less_than_equal": "debe ser menor o igual que {le}",
    "string_too_short": "debe tener al menos {min_length} caracteres",
    "string_too_long": "debe tener como máximo {max_length} caracteres",
    "literal_error": "no es un valor permitido",
    "enum_error": "no es un valor permitido",
    "extra_forbidden": "no es un campo permitido",
}


def translate_validation_errors(errors: list[dict]) -> list[dict]:
    return [_translate_error(error) for error in errors]


def _translate_error(error: dict) -> dict:
    error_type = error.get("type", "")
    if error_type == "value_error":
        ctx_error = error.get("ctx", {}).get("error")
        if ctx_error is not None:
            message = str(ctx_error)
        else:
            message = error.get("msg", "")
            if message.startswith("Value error, "):
                message = message[len("Value error, ") :]
    else:
        template = _VALIDATION_MESSAGES.get(error_type)
        if template is None:
            message = error.get("msg", "")
        else:
            try:
                message = template.format(**error.get("ctx", {}))
            except (KeyError, IndexError):
                message = template
    return {
        "type": error_type,
        "loc": list(error.get("loc", [])),
        "msg": message,
    }
