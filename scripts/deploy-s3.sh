#!/usr/bin/env bash
# Build and deploy the static editor to S3-compatible object storage.
# Credentials come from the named AWS profile, never from this repository.
set -euo pipefail

ENDPOINT="${S3_ENDPOINT:-https://is3.cloudhost.id}"
REGION="${S3_REGION:-ap-southeast-3}"
PROFILE="${S3_PROFILE:-sintaks}"
BUCKET="${S3_BUCKET:-editor.sintaks.dev}"
DRY_RUN="${DEPLOY_DRY_RUN:-0}"

# is3.cloudhost.id rejects aws-chunked trailer uploads (HTTP 411).
export AWS_REQUEST_CHECKSUM_CALCULATION="${AWS_REQUEST_CHECKSUM_CALCULATION:-when_required}"

if [[ ! -f dist/index.html ]]; then
  echo "dist/index.html is missing. Run 'pnpm build' before deploying." >&2
  exit 1
fi

if [[ ! -f dist/sw.js ]]; then
  echo "dist/sw.js is missing. The service worker build did not run." >&2
  exit 1
fi

AWS=(aws --profile "$PROFILE" --endpoint-url "$ENDPOINT" --region "$REGION")

run() {
  echo "\$ ${*}"
  if [[ "$DRY_RUN" == "1" ]]; then return 0; fi
  "${AWS[@]}" "$@"
}

echo "Deploying dist/ to s3://${BUCKET} (${ENDPOINT})"

# Hashed assets are immutable: cache them for a year.
run s3 sync dist "s3://${BUCKET}" \
  --exclude "index.html" \
  --exclude "sw.js" \
  --exclude "manifest.webmanifest" \
  --exclude "robots.txt" \
  --exclude "sitemap.xml" \
  --cache-control "public, max-age=31536000, immutable" \
  --only-show-errors

# Entry points must revalidate so a new deploy is picked up immediately.
run s3 cp dist/index.html "s3://${BUCKET}/index.html" \
  --content-type "text/html; charset=utf-8" \
  --cache-control "no-cache, no-store, must-revalidate" \
  --only-show-errors

run s3 cp dist/sw.js "s3://${BUCKET}/sw.js" \
  --content-type "text/javascript; charset=utf-8" \
  --cache-control "no-cache, no-store, must-revalidate" \
  --only-show-errors

run s3 cp dist/manifest.webmanifest "s3://${BUCKET}/manifest.webmanifest" \
  --content-type "application/manifest+json; charset=utf-8" \
  --cache-control "no-cache, no-store, must-revalidate" \
  --only-show-errors

if [[ -f dist/robots.txt ]]; then
  run s3 cp dist/robots.txt "s3://${BUCKET}/robots.txt" \
    --content-type "text/plain; charset=utf-8" \
    --cache-control "public, max-age=3600" \
    --only-show-errors
fi

if [[ "${DEPLOY_DELETE:-0}" == "1" ]]; then
  echo "Removing objects that no longer exist in dist/ ..."
  run s3 sync dist "s3://${BUCKET}" --delete --only-show-errors
fi

echo "Deploy complete. Verify https://editor.sintaks.dev/ and the service worker."
