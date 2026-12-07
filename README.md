# FinCore

FinCore is a small, beginner-friendly simulated digital wallet and payment platform.
It uses **Next.js + TypeScript** for the customer screen, **Express** for business APIs,
**FastAPI + Python** for calculations and risk checks, and Docker Compose for local services.

> This project uses simulated money only. It never processes real payments or stores real credentials.

## Start quickly

### 1. Backend
```bash
cd backend
npm install
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

### 3. Python analytics service
```bash
cd python-service
python -m pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 4. Docker (optional)
```bash
docker compose up --build
```

## Demo accounts

The app creates a demo user automatically. The UI can also call the backend with:

- `POST /api/auth/demo-login`
- `GET /api/wallets`
- `POST /api/transfers`

Use the Swagger UI at http://localhost:4000/api-docs.

## Documentation

- [15 assessment checklist](docs/ASSESSMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API collection](postman/FinCore.postman_collection.json)
- [Deployment and recovery](docs/DEPLOYMENT.md)
- [Incident runbook](docs/INCIDENTS.md)
- [Database migration](database/schema.sql)
