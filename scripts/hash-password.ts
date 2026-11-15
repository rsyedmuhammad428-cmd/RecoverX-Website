/**
 * Prints a bcrypt hash for ADMIN_PASSWORD_HASH.
 * Usage: npm run hash-password -- "your strong password"
 */
import bcrypt from "bcryptjs";

const password = process.argv[2];
if (!password || password.length < 12) {
  console.error('Usage: npm run hash-password -- "a password of at least 12 characters"');
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 12);
console.log("\nFor Vercel (Project Settings -> Environment Variables), paste the hash as is:");
console.log(hash);
console.log("\nFor a local .env file, every $ must be escaped as \\$ (Next.js expands $):");
console.log(`ADMIN_PASSWORD_HASH=${hash.replaceAll("$", "\\$")}`);
