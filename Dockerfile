# Party-mode server for Render (or any Docker host): serves the built site and the
# /ws game socket on $PORT, with the Python and C/C++ toolchains the runner needs.
# Player code is untrusted: it runs as the unprivileged `node` user inside this
# throwaway container, never on a laptop or on the static host.
FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 gcc g++ libc6-dev \
  && rm -rf /var/lib/apt/lists/*

# No git hooks inside an image; CI mode keeps pnpm non-interactive.
ENV HUSKY=0 CI=true
WORKDIR /app
RUN corepack enable

# Dependencies first, so code changes don't re-download them.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
# Built as root and left root-owned: the `node` user that runs player code can read
# the app but can't modify the server. Runs only get a scratch dir under /tmp.
RUN pnpm build

USER node
ENV NODE_ENV=production
EXPOSE 3001
CMD ["node", "server/index.js"]
