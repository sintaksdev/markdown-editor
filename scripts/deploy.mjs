import { execFileSync, execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const endpoint = process.env.S3_ENDPOINT ?? 'https://is3.cloudhost.id';
const region = process.env.S3_REGION ?? 'ap-southeast-3';
// CI supplies AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY and no profile; locally
// the named profile is used instead.
const profile = process.env.S3_PROFILE ?? (process.env.AWS_ACCESS_KEY_ID ? '' : 'markdown.ai.id');
const bucket = process.env.S3_BUCKET ?? 'markdown.ai.id';
const dryRun = process.env.DEPLOY_DRY_RUN === '1';
const uploadTimeoutMs = Math.max(5_000, Number(process.env.S3_UPLOAD_TIMEOUT_MS ?? 60_000));
const uploadRetries = Math.max(0, Number(process.env.S3_UPLOAD_RETRIES ?? 3));

// is3.cloudhost.id rejects aws-chunked trailer uploads (HTTP 411
// MissingContentLength); without a required checksum the CLI sends plain
// Content-Length requests the endpoint accepts.
process.env.AWS_REQUEST_CHECKSUM_CALCULATION ??= 'when_required';

if (!existsSync('dist/index.html')) {
  console.error('dist/index.html is missing. Run the build before deploying.');
  process.exit(1);
}
if (!existsSync('dist/sw.js')) {
  console.error('dist/sw.js is missing. The service worker build did not run.');
  process.exit(1);
}

const baseArgs = [
  ...(profile ? ['--profile', profile] : []),
  '--endpoint-url',
  endpoint,
  '--region',
  region,
];

const runSync = (args) => {
  console.log(`$ aws ${args.join(' ')}`);
  if (!dryRun) execFileSync('aws', args, { stdio: 'inherit' });
};

// Upload one entry point with bounded time and retry with backoff; is3 can
// stall connections, so a hung request must fail and retry instead of
// blocking the deploy forever.
const upload = async (file, key, contentType) => {
  const args = [
    's3api',
    'put-object',
    '--bucket',
    bucket,
    '--key',
    key,
    '--body',
    file,
    ...baseArgs,
    '--content-type',
    contentType,
    '--cache-control',
    'no-cache, no-store, must-revalidate',
  ];

  let lastError = null;
  for (let attempt = 0; attempt <= uploadRetries; attempt += 1) {
    try {
      if (dryRun) {
        console.log(`$ aws ${args.join(' ')}`);
        return;
      }
      await execFileAsync('aws', args, { timeout: uploadTimeoutMs });
      return;
    } catch (err) {
      lastError = err;
      if (attempt < uploadRetries) {
        const backoffMs = 1_000 * 2 ** attempt;
        console.warn(
          `retry ${attempt + 1}/${uploadRetries} in ${backoffMs / 1000}s: s3://${bucket}/${key}`,
        );
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }
  }
  throw lastError;
};

// Create the bucket on first deploy and apply the same public-read policy the
// other sintaks.dev sites use; the CDN in front of the bucket reads objects
// anonymously. The policy is applied on every deploy, not just at creation:
// is3 answers create-bucket with a response awscli cannot parse, so the first
// run can create the bucket and then die before the policy step.
const bucketPolicy = JSON.stringify({
  Version: "2012-10-17",
  Statement: [
    {
      Sid: "PublicReadWebsiteObjects",
      Effect: "Allow",
      Principal: "*",
      Action: "s3:GetObject",
      Resource: `arn:aws:s3:::${bucket}/*`,
    },
  ],
});

const bucketExists = () => {
  try {
    execFileSync("aws", ["s3api", "head-bucket", "--bucket", bucket, ...baseArgs], {
      stdio: "pipe",
    });
    return true;
  } catch {
    return false;
  }
};

const ensureBucket = () => {
  if (dryRun) {
    console.log(`would ensure bucket ${bucket} exists with public-read policy`);
    return;
  }
  if (!bucketExists()) {
    console.log(`creating bucket ${bucket}`);
    try {
      execFileSync("aws", ["s3api", "create-bucket", "--bucket", bucket, ...baseArgs], {
        stdio: "inherit",
      });
    } catch (err) {
      // is3 often creates the bucket but returns an empty body that awscli
      // fails to parse; treat the create as successful only if the bucket is
      // really there afterwards.
      if (!bucketExists()) throw err;
      console.warn("create-bucket reported an error but the bucket exists; continuing");
    }
  } else {
    console.log(`bucket ${bucket} exists`);
  }
  execFileSync(
    "aws",
    ["s3api", "put-bucket-policy", "--bucket", bucket, "--policy", bucketPolicy, ...baseArgs],
    { stdio: "inherit" },
  );
};

const start = Date.now();
console.log(`Deploying dist/ to s3://${bucket} (${endpoint})`);
ensureBucket();

// Hashed assets, icons, and fonts are immutable: cache them for a year.
// Entry points are excluded here and uploaded below with no-cache headers.
// Without --delete: stale chunks stay available so open tabs on the previous
// version never hit version-skew import failures.
runSync([
  's3',
  'sync',
  'dist',
  `s3://${bucket}`,
  ...baseArgs,
  '--exclude',
  'index.html',
  '--exclude',
  'sw.js',
  '--exclude',
  'manifest.webmanifest',
  '--exclude',
  'robots.txt',
  '--exclude',
  'sitemap.xml',
  '--exclude',
  'llms.txt',
  '--exclude',
  'og-image.png',
  '--cache-control',
  'public, max-age=31536000, immutable',
  '--only-show-errors',
]);

// Entry points must revalidate so a new deploy is picked up immediately.
await upload('dist/index.html', 'index.html', 'text/html; charset=utf-8');
await upload('dist/sw.js', 'sw.js', 'text/javascript; charset=utf-8');
await upload(
  'dist/manifest.webmanifest',
  'manifest.webmanifest',
  'application/manifest+json; charset=utf-8',
);
await upload('dist/robots.txt', 'robots.txt', 'text/plain; charset=utf-8');
if (existsSync('dist/sitemap.xml')) {
  await upload('dist/sitemap.xml', 'sitemap.xml', 'application/xml; charset=utf-8');
}
// Crawlers and answer engines re-read these, and social platforms re-scrape the
// card image, so they must not be cached as immutable for a year.
if (existsSync('dist/llms.txt')) {
  await upload('dist/llms.txt', 'llms.txt', 'text/plain; charset=utf-8');
}
if (existsSync('dist/og-image.png')) {
  await upload('dist/og-image.png', 'og-image.png', 'image/png');
}

console.log(
  `${dryRun ? 'Dry run complete' : 'Deployed'}: ${bucket} in ${Math.round((Date.now() - start) / 1000)}s`,
);
console.log(`Verify https://${bucket}/ loads and the service worker registers.`);
