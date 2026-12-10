import math
from typing import Any, Generic, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total: int
    total_pages: int


class APIResponse(BaseModel, Generic[T]):
    success: bool = True
    data: T
    message: str = "OK"


class PaginatedResponse(BaseModel, Generic[T]):
    success: bool = True
    data: list[T]
    meta: PaginationMeta
    message: str = "OK"


class ErrorFieldDetail(BaseModel):
    field: str
    message: str


class ErrorBody(BaseModel):
    code: str
    message: str
    details: Any = None


class ErrorResponse(BaseModel):
    success: bool = False
    error: ErrorBody


def ok_response(data: T, message: str = "OK") -> dict[str, Any]:
    return {
        "success": True,
        "data": data,
        "message": message,
    }


def paginated_response(
    *,
    data: list[Any],
    page: int,
    page_size: int,
    total: int,
    message: str = "OK",
) -> dict[str, Any]:
    total_pages = math.ceil(total / page_size) if page_size > 0 and total > 0 else 0
    return {
        "success": True,
        "data": data,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": total_pages,
        },
        "message": message,
    }
