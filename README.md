# Poshe

Poshe is a curated fashion storefront built with Next.js (frontend) and Django REST Framework (backend).

## Stack

- Frontend: Next.js App Router, React, Tailwind CSS (`frontend/`)
- Backend: Django + Django REST Framework (`backend/`)
- Payments: Stripe / Paystack (configured via backend env)

## Local development

### 1) Backend

```bash
cd backend
python3 -m venv venv
./venv/bin/pip install -r requirements.txt
cp .env.example .env  # then set secrets/keys
./venv/bin/python manage.py migrate
./venv/bin/python manage.py seed
./venv/bin/python manage.py seed_real_images
./venv/bin/python manage.py runserver 8010
```

API: `http://localhost:8010/api/`  
Admin: `http://localhost:8010/admin/`

### 2) Frontend

```bash
cd frontend
cp .env.example .env
pnpm install
pnpm dev
```

Storefront: `http://localhost:3010`

## Environment

- `frontend/.env.example` — frontend config (`NEXT_PUBLIC_API_URL`, site name).
- `backend/.env.example` — backend config (CORS/CSRF, payment keys, frontend URL).

## Verification

Backend:

```bash
cd backend
./venv/bin/python manage.py check
./venv/bin/python manage.py test
```

Frontend:

```bash
cd frontend
pnpm exec tsc --noEmit
pnpm build
```

## Notes

- Product images are seeded locally into `backend/media/` by `seed_real_images` (Unsplash source URLs, downloaded at seed time). `backend/media/` and `.env` files are not committed.
- Use test payment keys for local development.
