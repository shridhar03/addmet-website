#!/usr/bin/env bash
# Builds the static GitHub Pages version of the site into ./out.
# Server-only parts (API routes, admin panel, sign-in, cart/checkout/orders,
# middleware) can't run on GitHub Pages, so they are left out of this build only.
# Run it in CI or in a throwaway copy: it deletes those files from the working tree.
set -euo pipefail
rm -rf src/app/api src/app/mcp src/app/.well-known src/app/index.md src/app/admin src/app/auth src/app/media src/components/admin src/middleware.ts \
  "src/app/(site)/account" "src/app/(site)/cart" "src/app/(site)/checkout" "src/app/(site)/order-confirmation" || true
# Public address used for canonical links, the sitemap and structured data.
export NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-https://shridhar03.github.io/addmet-website}"
GITHUB_PAGES=true npx next build
touch out/.nojekyll
