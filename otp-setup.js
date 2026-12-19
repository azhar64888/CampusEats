// Creates the admin's OTP key, saves it in .env and shows how to add it to the phone.
// Safe to run again: it shows the same key. To get a new key, clear ADMIN_OTP_SECRET in .env first.
const fs = require('fs');
const path = require('path');
const { newSecret } = require('./utils/otp');

const file = path.join(__dirname, '.env');
if (!fs.existsSync(file)) {
  console.error('Create the .env file first (see README.md), then run this again.');
  process.exit(1);
}

let env = fs.readFileSync(file, 'utf8');
const saved = env.match(/^ADMIN_OTP_SECRET=([A-Z2-7]{32})[ \t]*$/m);
const secret = saved ? saved[1] : newSecret();
if (!saved) {
  const line = 'ADMIN_OTP_SECRET=' + secret;
  if (/^ADMIN_OTP_SECRET=/m.test(env)) env = env.replace(/^ADMIN_OTP_SECRET=.*$/m, line);
  else env = env + (env === '' || env.endsWith('\n') ? '' : '\n') + line + '\n';
  fs.writeFileSync(file, env);
}

console.log(`
${saved ? 'Your admin OTP key (already saved in .env):' : 'New admin OTP key, saved in .env:'}

    ${secret.match(/.{4}/g).join(' ')}

1. Open Google Authenticator (or any authenticator app) on your phone.
2. Tap +, then "Enter a setup key".
3. Account name: CampusEats admin. Key: the key above. Type: Time based.
4. Restart the server, then log in as admin with the password and the 6-digit code.

Keep this key private. Anyone who has it can make your codes.
`);
