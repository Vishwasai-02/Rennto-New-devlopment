"""Payment repositories delegate to infrastructure.repositories."""
from apps.payments.infrastructure.repositories import PaymentTransactionRepository

__all__ = ["PaymentTransactionRepository"]
