"""Utility functions for camelCase transformation, validation, and serialization."""
from __future__ import annotations

import re
from typing import Any


def to_camel_case(snake_str: str) -> str:
    """Convert snake_case string to camelCase."""
    components = snake_str.split("_")
    return components[0] + "".join(x.title() for x in components[1:])


def to_snake_case(camel_str: str) -> str:
    """Convert camelCase string to snake_case."""
    return re.sub(r"(?<!^)(?=[A-Z])", "_", camel_str).lower()


def transform_dict_keys(data: Any, transformer: callable) -> Any:
    """Recursively transform dictionary keys using provided transformer function."""
    if isinstance(data, dict):
        return {transformer(k): transform_dict_keys(v, transformer) for k, v in data.items()}
    if isinstance(data, list):
        return [transform_dict_keys(item, transformer) for item in data]
    return data


def to_camel_case_dict(data: Any) -> Any:
    """Recursively convert all dictionary keys to camelCase."""
    return transform_dict_keys(data, to_camel_case)


def to_snake_case_dict(data: Any) -> Any:
    """Recursively convert all dictionary keys to snake_case."""
    return transform_dict_keys(data, to_snake_case)


def normalize_mobile(mobile: str) -> str:
    """
    Validate and normalize Indian mobile number to E.164 format (+91XXXXXXXXXX).
    Accepts 10 digits or 10 digits with +91 or 91 prefix.
    """
    clean = re.sub(r"[^\d+]", "", mobile.strip())
    if clean.startswith("+91") and len(clean) == 13:
        return clean
    if clean.startswith("91") and len(clean) == 12:
        return f"+{clean}"
    if len(clean) == 10:
        return f"+91{clean}"
    return clean
