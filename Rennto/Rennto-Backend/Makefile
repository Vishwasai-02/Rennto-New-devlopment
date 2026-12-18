.PHONY: help run migrate makemigrations test lint format clean docker-up docker-down

help:
	@echo "Available commands:"
	@echo "  make run             - Start development server"
	@echo "  make migrate         - Apply database migrations"
	@echo "  make makemigrations  - Generate new migrations"
	@echo "  make test            - Run pytest suite"
	@echo "  make lint            - Check code style"
	@echo "  make schema          - Generate OpenAPI schema (docs/api/openapi.yaml)"
	@echo "  make docker-up       - Start services with docker-compose"
	@echo "  make docker-down     - Stop docker-compose services"

run:
	python manage.py runserver 0.0.0.0:8000

migrate:
	python manage.py migrate

makemigrations:
	python manage.py makemigrations

test:
	pytest

lint:
	flake8 . --count --max-line-length=120 --statistics || true

schema:
	python manage.py spectacular --file docs/api/openapi.yaml

docker-up:
	docker compose up --build -d

docker-down:
	docker compose down
