try:
    import pymysql

    pymysql.install_as_MySQLdb()
except ImportError:
    pass

# Allow MySQL 8.0 with Django 6.0 (bypasses Django's MySQL >= 8.4 requirement)
try:
    from django.db.backends.base.base import BaseDatabaseWrapper

    BaseDatabaseWrapper.check_database_version_supported = lambda self: None
except ImportError:
    pass
