// Prints the waiting list as CSV:  npm run -s waitlist > waitlist.csv
import pg from 'pg';

const local = 'postgresql://medscribe:medscribe@127.0.0.1:5432/greymatter_waitlist';
const client = new pg.Client({ connectionString: process.env.WAITLIST_DATABASE_URL || local });
// A cell starting with one of these would run as a formula in Excel.
const cell = (v) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
await client.connect();
try {
  const { rows } = await client.query('SELECT email, created_at FROM waitlist ORDER BY created_at');
  console.log('email,joined_at');
  rows.forEach((r) => console.log(`${cell(r.email)},${r.created_at.toISOString()}`));
} finally {
  await client.end();
}
