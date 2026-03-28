const { execSync } = require('child_process');
try {
  const result = execSync('npx prisma db push --accept-data-loss', { encoding: 'utf-8', stdio: 'pipe' });
  console.log("SUCCESS:\n" + result);
} catch (e) {
  console.log("STDOUT:\n" + e.stdout);
  console.log("STDERR:\n" + e.stderr);
}
