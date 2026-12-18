"""Development environment settings."""
from .base import *

DEBUG = True
ALLOWED_HOSTS = ["*"]
OTP_PROVIDER = os.getenv("OTP_PROVIDER", "demo")
USE_I18N = False
