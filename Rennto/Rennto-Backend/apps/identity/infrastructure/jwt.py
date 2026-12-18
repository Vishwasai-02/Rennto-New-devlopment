"""Custom JWT token serializer that injects role-based claims into token payload."""
from __future__ import annotations

from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import Token


class RenntoTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Extend SimpleJWT token pair serializer to embed role-based claims.

    Additional claims embedded in the access token payload:
      - role:    User.Role (OWNER | TENANT | ADMIN)
      - mobile:  normalized mobile number (+91XXXXXXXXXX)
      - isVerified: whether mobile is verified
    """

    @classmethod
    def get_token(cls, user) -> Token:  # type: ignore[override]
        token = super().get_token(user)
        # Inject role-based identity claims
        token["role"] = getattr(user, "role", "TENANT")
        token["mobile"] = getattr(user, "mobile", "")
        token["isVerified"] = getattr(user, "is_mobile_verified", False)
        return token
