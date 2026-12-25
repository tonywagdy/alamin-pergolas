/**
 * Manual CLI helper to grant or revoke Firebase Auth Custom Claims for Alamin Pergolas admins.
 * Usage (requires Firebase Admin credentials via GOOGLE_APPLICATION_CREDENTIALS):
 *   node functions/set-admin-claim.js --email user@example.com --role owner
 *   node functions/set-admin-claim.js --email user@example.com --role admin
 *   node functions/set-admin-claim.js --email user@example.com --role revoke
 */
const ALLOWED_ROLES = new Set(['owner', 'admin', 'revoke']);

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--email') args.email = argv[++i];
    else if (argv[i] === '--role') args.role = argv[++i];
  }
  if (!args.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(args.email)) {
    throw new Error('Provide a valid --email address');
  }
  if (!args.role || !ALLOWED_ROLES.has(args.role)) {
    throw new Error('Provide --role owner | admin | revoke');
  }
  return args;
}

async function applyAdminClaim(email, role) {
  const { initializeApp, getApps } = require('firebase-admin/app');
  const { getAuth } = require('firebase-admin/auth');
  if (!getApps().length) initializeApp();
  const auth = getAuth();
  const user = await auth.getUserByEmail(email);
  const claims = role === 'revoke' ? { admin: false, role: null } : { admin: true, role };
  await auth.setCustomUserClaims(user.uid, claims);
  return { uid: user.uid, email: user.email, claims };
}

if (require.main === module) {
  const { email, role } = parseArgs(process.argv.slice(2));
  applyAdminClaim(email, role)
    .then((res) => {
      console.log('Updated custom claims:', JSON.stringify(res));
    })
    .catch((err) => {
      console.error('Failed to update custom claims:', err.message);
      process.exitCode = 1;
    });
}

module.exports = { parseArgs, applyAdminClaim };
