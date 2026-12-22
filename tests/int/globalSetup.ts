import { execFileSync } from 'child_process'
import { fileURLToPath } from 'url'

// payload's exports map hides bin.js, so point at the installed file directly;
// running it with the current node needs no shell and no pnpm shim on Windows.
const payloadBin = fileURLToPath(new URL('../../node_modules/payload/bin.js', import.meta.url))

// The D1 adapter never schema-pushes, so a fresh local D1 has no tables until
// the committed migrations run (the same path deploys take). Payload refuses
// to boot without a secret, and CI and fresh checkouts have no .env.
// site-core switches the CLI to remote D1 bindings when NODE_ENV=production,
// so pin it here; an inherited production env must never migrate remote D1.
// stdin is ignored because a legacy dev-push marker (batch -1) makes migrate
// prompt, and a closed stdin cancels that prompt instead of hanging the run.
export default function setup(): void {
  process.env.PAYLOAD_SECRET ??= 'int-test-secret'
  execFileSync(process.execPath, [payloadBin, 'migrate'], {
    env: { ...process.env, NODE_ENV: 'test', CI: 'true' },
    stdio: ['ignore', 'inherit', 'inherit'],
    timeout: 300_000,
  })
}
