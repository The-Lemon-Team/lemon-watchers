FROM node:20-alpine AS deps
WORKDIR /app

COPY package.json ./
COPY .docker-stage ./docker-stage

# Rewrite local monorepo relative file:../lemon-actions/packages/* links to staged ./docker-stage/@lemon/*
RUN node -e " \
  const fs = require('fs'); \
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8')); \
  const map = { \
    '@lemon/ai-neurons': 'file:./docker-stage/@lemon/ai-neurons', \
    '@lemon/core-combinator': 'file:./docker-stage/@lemon/core-combinator', \
    '@lemon/core-combinator-sdk': 'file:./docker-stage/@lemon/core-combinator-sdk', \
    '@lemon/media-hub-neurons': 'file:./docker-stage/@lemon/media-hub-neurons', \
    '@lemon/seasons-neurons': 'file:./docker-stage/@lemon/seasons-neurons' \
  }; \
  for (const [k, v] of Object.entries(map)) { \
    if (pkg.dependencies && pkg.dependencies[k]) pkg.dependencies[k] = v; \
  } \
  fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2)); \
  for (const dir of fs.readdirSync('./docker-stage/@lemon')) { \
    const subPkgPath = './docker-stage/@lemon/' + dir + '/package.json'; \
    const subPkg = JSON.parse(fs.readFileSync(subPkgPath, 'utf8')); \
    if (subPkg.dependencies) { \
      for (const depName of Object.keys(subPkg.dependencies)) { \
        if (depName.startsWith('@lemon/')) { \
          const shortName = depName.replace('@lemon/', ''); \
          subPkg.dependencies[depName] = 'file:../' + shortName; \
        } \
      } \
      fs.writeFileSync(subPkgPath, JSON.stringify(subPkg, null, 2)); \
    } \
  } \
"

RUN npm install --omit=dev --no-package-lock && npm cache clean --force

FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3040

COPY --from=deps /app/package.json ./package.json
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/docker-stage ./docker-stage
COPY dist ./dist
COPY public ./public
COPY frontend/dist ./frontend/dist

EXPOSE 3040

HEALTHCHECK --interval=15s --timeout=5s --retries=5 --start-period=15s \
  CMD wget -qO- http://127.0.0.1:3040/health || exit 1

CMD ["node", "dist/index.js"]
