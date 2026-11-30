# Build from the repository root: docker build -f apps/api/Dockerfile -t lang-api:<version> .
# Node 26 runs the TypeScript sources directly (type stripping), so there is no bundle step. The
# first stage installs only the production dependencies of @yalda/api and @yalda/shared from the
# frozen lockfile; the runtime image copies that tree and runs as the unprivileged `node` user.
FROM node:26-slim AS deps
WORKDIR /app
RUN npm install --global pnpm@12.17.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --prod --filter @yalda/api...
COPY packages/shared/src packages/shared/src
COPY apps/api/src apps/api/src

FROM node:26-slim
ENV NODE_ENV=production \
    DATABASE_PATH=/data/lang.sqlite \
    PORT=8080
WORKDIR /app
COPY --from=deps /app /app
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 8080
CMD ["node", "apps/api/src/server.ts"]
