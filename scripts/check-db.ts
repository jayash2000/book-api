import { prisma } from '../src/lib/prisma';

(async function () {
  try {
    const result = await prisma.$queryRaw`
    SELECT
    current_database() AS database,
    current_user AS username,
    version() AS version
    `;

    console.log('Database connection successful');
    console.log(result);
  } catch (error) {
    console.error(`Database connection failed: ${error}`);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
})();
