FROM node:22-alpine

WORKDIR /app

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NEXT_TELEMETRY_DISABLED=1

RUN corepack enable

COPY src/package.json src/pnpm-lock.yaml ./
RUN pnpm install --no-frozen-lockfile

COPY src .

EXPOSE 30002

CMD ["pnpm", "dev", "-H", "0.0.0.0", "-p", "30002"]
