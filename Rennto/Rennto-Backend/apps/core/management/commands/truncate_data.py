"""Management command to truncate all data from database tables while preserving table structures."""
from django.core.management.base import BaseCommand
from django.db import connection


class Command(BaseCommand):
    help = "Truncates and deletes all data in database tables, preserving schemas and migrations."

    def handle(self, *args, **options):
        self.stdout.write(self.style.WARNING("Starting database data truncation..."))

        with connection.cursor() as cursor:
            # Disable foreign key constraints to allow truncating parent tables
            cursor.execute("SET FOREIGN_KEY_CHECKS = 0;")

            cursor.execute("SHOW TABLES;")
            all_tables = [row[0] for row in cursor.fetchall()]

            # We preserve migration history, content types, and permissions
            preserved_tables = {
                "django_migrations",
                "django_content_type",
                "auth_permission",
                "auth_group",
            }

            truncated_count = 0
            for table in all_tables:
                if table in preserved_tables:
                    continue
                cursor.execute(f"TRUNCATE TABLE `{table}`;")
                self.stdout.write(self.style.SUCCESS(f"  [OK] Truncated table: {table}"))
                truncated_count += 1

            # Re-enable foreign key constraints
            cursor.execute("SET FOREIGN_KEY_CHECKS = 1;")

        self.stdout.write(
            self.style.SUCCESS(
                f"\nSuccessfully truncated all data across {truncated_count} tables! All tables are now empty."
            )
        )
