"# Logistics-Customs-Management-System" 
# Logistics & Customs Management System

Monorepo for a full-stack logistics and customs management application with a React frontend, Express.js REST API, and PostgreSQL database.

## Stack

- **frontend/**: React + Vite + TypeScript + Tailwind CSS
- **backend/**: Node.js + Express.js + TypeScript + JWT + PostgreSQL
- **docs/**: architecture, database schema, API documentation, screenshots

## Key Features

- JWT authentication and role-based access control
- Dashboard with business analytics
- Client and supplier management
- Shipping and customs operations
- Directory management
- Invoice and payment management
- Currency and VAT (TVA) calculations
- Search, filtering, and pagination
- Responsive user interface

## Quick Structure

```text
frontend/src/
backend/src/
backend/routes/
backend/controllers/
backend/middleware/
backend/models/
database/
docs/
```

## Run Locally

Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on:

```
http://localhost:5173
```

Backend

```bash
cd backend
npm install
npm run dev
```

Runs on:

```
http://localhost:5000
```

Database

```text
Import database/schema.sql into PostgreSQL.
```
