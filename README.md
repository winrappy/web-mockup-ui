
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
pnpm dev
# or
npm run dev
# or
yarn dev
```

Open your browser and go to [http://localhost:{HOST_PORT}](http://localhost:{HOST_PORT})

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

Open your browser and go to [http://localhost:{HOST_PORT}](http://localhost:{HOST_PORT})