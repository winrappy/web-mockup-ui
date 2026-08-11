FROM node:22-alpine

WORKDIR /app

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NEXT_TELEMETRY_DISABLED=1

RUN corepack enable

COPY src/package.json src/pnpm-lock.yaml ./
RUN pnpm install --no-frozen-lockfile --ignore-scripts

COPY src .

EXPOSE 18888

CMD ["./node_modules/.bin/next", "dev", "-H", "0.0.0.0", "-p", "18888"]
