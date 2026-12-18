"""Payment serializers delegate to interfaces.serializers."""
from apps.payments.interfaces.serializers import PaymentTransactionSerializer

__all__ = ["PaymentTransactionSerializer"]
