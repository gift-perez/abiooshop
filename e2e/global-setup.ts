import { execSync } from 'child_process';

export default async function globalSetup() {
    if (process.env.SKIP_GLOBAL_SETUP) {
        console.log('[E2E] SKIP_GLOBAL_SETUP set — skipping database reset.');
        return;
    }

    console.log('\n[E2E] Resetting database with fresh seed...');
    execSync('php artisan migrate:fresh --seed --force', {
        stdio: 'inherit',
        cwd: process.cwd(),
    });
    console.log('[E2E] Database ready.\n');
}
