# Placement Training Management System (PTMS)

A web-based system to plan, deliver, monitor, and report on vendor-led placement training programmes for colleges.

## Architecture

- **Backend**: Java 17 + Spring Boot 3.2, Spring Security (JWT), Spring Data JPA, PostgreSQL
- **Frontend**: React 18 + TypeScript, Vite, shadcn/ui, TanStack Query, React Router v6
- **Database**: PostgreSQL 16
- **Containerization**: Docker + Docker Compose

## Project Structure

```
Training_portal/
├── backend/          # Spring Boot REST API
├── frontend/         # React SPA
├── docker-compose.yml
├── .env.example
└── README.md
```

## Quick Start

### Prerequisites
- Java 17+
- Node.js 18+
- PostgreSQL 16+ (or Docker)
- Maven 3.9+

### Using Docker Compose

```bash
# Copy environment file
cp .env.example .env

# Start all services
docker-compose up -d

# Access the application
# Frontend: http://localhost:5173
# Backend API: http://localhost:8080
# Swagger UI: http://localhost:8080/swagger-ui.html
# PostgreSQL: localhost:5432
```

### Manual Setup

#### Database
```bash
# Create PostgreSQL database
createdb ptms_db
```

#### Backend
```bash
cd backend
mvn clean install
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

#### Frontend
```bash
cd frontend
pnpm install
pnpm dev
```

## Default Credentials

| Role          | Email              | Password   |
|---------------|--------------------|------------|
| Vendor Admin  | admin@ptms.com     | Admin@123  |

## Roles

1. **Vendor Administrator** — Full system access, programme management
2. **College Administrator** — College-scoped student/batch/report management
3. **Teacher/Trainer** — Session delivery, attendance, evaluations
4. **Student** — View schedule, submit assignments, take assessments

## API Documentation

Once running, access Swagger UI at: `http://localhost:8080/swagger-ui.html`

## Programme Details

- **Programme**: Communication Skills Development — Beginner Level
- **Students**: 400 (10 batches × 40 students)
- **Duration**: 30 hours per batch (10 days × 3 hours)
- **Modules**: 10 curriculum modules

## License

Private — All rights reserved.
