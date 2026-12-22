import { execFileSync } from 'child_process'

// The D1 adapter never schema-pushes, so a fresh local D1 has no tables until
// the committed migrations run (the same path deploys take). Payload refuses
// to boot without a secret, and CI and fresh checkouts have no .env.
export default function setup(): void {
  process.env.PAYLOAD_SECRET ??= 'int-test-secret'
  execFileSync('pnpm', ['exec', 'payload', 'migrate'], { stdio: 'inherit' })
}
