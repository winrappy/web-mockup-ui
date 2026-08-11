
# Web Mockup UI

This project is a web-based mockup UI built with Next.js and TypeScript.

## Usage

Run copy env

```
cp .env.example .env
```

### 1. Run with Standard Commands

Install dependencies:

```bash
pnpm install
# or
npm install
# or
yarn install
```

Start the development server:

```bash
pnpm dev -p 18888
# or
npm run dev -- -p 18888
# or
yarn dev -p 18888
```

Open your browser and go to [http://localhost:30002](http://localhost:30002)

---

### 2. Run with Docker Compose

1. Build and start the containers:

  ```bash
  docker-compose up -d
  ```

2. Check container status:

  ```bash
  docker-compose ps
  ```

3. To stop the containers:

  ```bash
  docker-compose down
  ```

Open the web UI at [http://localhost:30002](http://localhost:30002)

Gateway requests should go through nginx on port `80`, for example:

```bash
curl -H 'Host: customer-profile-internal-inquiry' http://127.0.0.1/api/v1/report/pnd53/inquiry
```

or when `/etc/hosts` already maps the hostname:

```bash
curl http://customer-profile-internal-inquiry/api/v1/report/pnd53/inquiry
```
