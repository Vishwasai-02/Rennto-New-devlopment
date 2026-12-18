"""Zero-indexed standard pagination for Rennto REST APIs."""
from __future__ import annotations

import math
from typing import Any, List
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

from shared.utils import to_camel_case_dict


class StandardPagination(PageNumberPagination):
    """
    Standard pagination matching Rennto API specifications:
    - Zero-indexed pages (page 0 is first page)
    - Query parameter `page` for page number (default 0)
    - Query parameter `size` for page size (default 20, max 100)
    - Output format:
      {
        "success": true,
        "data": [...],
        "pagination": { "page": 0, "size": 20, "totalElements": 100, "totalPages": 5 },
        "meta": { "requestId": "..." }
      }
    """

    page_query_param = "page"
    page_size_query_param = "size"
    page_size = 20
    max_page_size = 100

    def paginate_queryset(self, queryset: Any, request: Any, view: Any = None) -> List[Any] | None:
        """Offset page number by 1 because DRF paginator is 1-indexed internally."""
        requested_page = request.query_params.get(self.page_query_param, "0")
        try:
            page_int = int(requested_page)
            # Internal DRF pagination is 1-indexed: 0 -> 1, 1 -> 2, etc.
            internal_page = max(1, page_int + 1)
        except (ValueError, TypeError):
            internal_page = 1

        # Temporarily mock request GET to feed internal 1-based index to DRF
        mutable_params = request.query_params.copy()
        mutable_params[self.page_query_param] = str(internal_page)
        request._request.GET = mutable_params

        self.current_zero_indexed_page = internal_page - 1
        return super().paginate_queryset(queryset, request, view)

    def get_paginated_response(self, data: List[Any]) -> Response:
        """Construct spec-compliant paginated response."""
        total_elements = self.page.paginator.count
        size = self.get_page_size(self.request)
        total_pages = math.ceil(total_elements / size) if size and total_elements > 0 else 0

        request_id = getattr(self.request, "request_id", "req_unknown")

        payload = {
            "success": True,
            "data": data,
            "pagination": {
                "page": getattr(self, "current_zero_indexed_page", 0),
                "size": size,
                "totalElements": total_elements,
                "totalPages": total_pages,
            },
            "meta": {
                "requestId": request_id,
            },
        }
        return Response(to_camel_case_dict(payload))

    @classmethod
    def paginate_and_respond(
        cls,
        request: Any,
        items: Any,
        serializer_class: Any = None,
        *,
        context: Any = None,
        view: Any = None,
    ) -> Response:
        """Paginate a QuerySet or list and return the standard paginated envelope."""
        paginator = cls()
        page = paginator.paginate_queryset(items, request, view=view)
        target = page if page is not None else items
        if serializer_class is not None:
            data = serializer_class(target, many=True, context=context or {}).data
        else:
            data = list(target)
        if page is not None:
            return paginator.get_paginated_response(data)
        from shared.response import standard_response
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=data, meta={"requestId": request_id})
