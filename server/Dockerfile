FROM node:22-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma
COPY prisma.config.ts ./
# Generation requires a syntactically valid URL but does not contact a database.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npx prisma generate
COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build

# Optional migration job target; use this image in the deployment release stage.
FROM builder AS migrate
CMD ["npm", "run", "prisma:deploy"]

FROM builder AS production-deps
RUN npm prune --omit=dev

FROM node:22-alpine AS migration-deps
WORKDIR /migrations
RUN apk add --no-cache openssl
RUN npm install --omit=dev --no-save --no-package-lock prisma@7.10.0 dotenv@17.2.3
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts

FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache dumb-init openssl
ENV NODE_ENV=production
COPY --chown=node:node --from=production-deps /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node --from=migration-deps /migrations /migrations
COPY --chown=node:node package*.json ./
USER node
EXPOSE 5001
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||5001)+'/api/health/ready',{signal:AbortSignal.timeout(4000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/main.js"]
