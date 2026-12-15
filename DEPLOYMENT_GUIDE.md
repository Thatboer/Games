# Deployment guide

This branch is development-only and has not been deployed. The app remains a static site. The generated Connect Four browser script is committed beside its TypeScript source, so the current hosting workflow does not require a runtime compiler.

For review, run npm ci --ignore-scripts --no-audit --no-fund, npm test, npm run test:browser, npm run benchmark and npm audit --audit-level=low. Inspect the changed source and generated output together. Use a separate preview origin for any manual auth or network testing. Do not include production secrets in the static site. Publishing requires a separate release decision.
