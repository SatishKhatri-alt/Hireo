# Hireo — Run Commands

All servers need to be running simultaneously for the full stack to work.
Open a separate terminal for each one.

---

## 1. Docker Services (Redis + n8n)

Redis and n8n are managed via Docker. Start both with:

```bash
docker start redis-server
docker start n8n
```

Or if starting fresh:

```bash
# Redis
docker run -d --name redis-server -p 6379:6379 redis:7-alpine

# n8n
docker run -d --name n8n -p 5678:5678 n8nio/n8n
```

Verify both are running:

```bash
docker ps
```

- Redis → `http://localhost:6379`
- n8n   → `http://localhost:5678`

---

## 2. FastAPI Backend

Run from the project root (`D:\hireo`):

```bash
cd D:\hireo
uvicorn backend.app:app --host 0.0.0.0 --port 8000 --reload
```

- API      → `http://localhost:8000`
- Swagger  → `http://localhost:8000/docs`

> **Important:** Must use `--host 0.0.0.0` so n8n (Docker) can reach the backend via `192.168.1.68:8000`

---

## 3. Frontend (React / Vite)

Run from the frontend directory:

```bash
cd D:\hireo\hire-smarter
bun run dev
```

- App → `http://localhost:3000` (or whichever port Vite picks)

---

## Quick Start (all at once)

Open 3 terminals and run in order:

| Terminal | Command |
|----------|---------|
| 1 | `docker start redis-server && docker start n8n` |
| 2 | `cd D:\hireo && uvicorn backend.app:app --host 0.0.0.0 --port 8000 --reload` |
| 3 | `cd D:\hireo\hire-smarter && bun run dev` |

---

## Network Reference

| Service  | URL |
|----------|-----|
| Frontend | `http://localhost:3000` |
| Backend  | `http://localhost:8000` |
| API Docs | `http://localhost:8000/docs` |
| n8n      | `http://localhost:5678` |
| Redis    | `localhost:6379` |
| Backend (LAN) | `http://192.168.1.68:8000` |

> **Note:** n8n workflows must use `http://192.168.1.68:8000` (not `localhost`) to reach the FastAPI backend from inside Docker.

---

## Troubleshooting

**n8n can't connect to backend (`ECONNREFUSED`)**
- Make sure backend is running with `--host 0.0.0.0`
- Make sure Windows Firewall allows port 8000:
  ```powershell
  # Run as Administrator
  netsh advfirewall firewall add rule name="FastAPI Port 8000" dir=in action=allow protocol=TCP localport=8000
  ```
- Use `192.168.1.68:8000` in n8n nodes, not `localhost`

**Redis connection error**
- Check Docker is running: `docker ps`
- Restart Redis: `docker start redis-server`

**Port already in use**
```bash
# Find what's using port 8000
netstat -ano | findstr :8000

# Kill by PID
taskkill /PID <PID> /F
```
