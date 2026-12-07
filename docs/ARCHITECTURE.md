# Architecture

## Services

- **Frontend:** Next.js customer dashboard
- **Backend:** Express business API and demo in-memory state
- **Python service:** Decimal calculations and risk classification
- **PostgreSQL:** System-of-record schema
- **Redis:** Reserved for caching and background jobs

## Important beginner note

The Express backend uses in-memory maps so you can learn and run it easily.
PostgreSQL is provided as the future system of record, with a starter ledger schema.
Before treating this as a real application, replace the maps with PostgreSQL transactions
and add the real migrations and credentials described in the handbook.

## Data ownership

- Express owns transfer and business API behavior.
- PostgreSQL owns persistent financial data.
- FastAPI owns calculations and risk decisions.
- Next.js owns presentation and user input.
