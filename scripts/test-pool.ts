import { prisma } from '../src/lib/prisma';

(async function main() {
  try {
    const queryCount = 20;

    console.log(`Starting ${queryCount} concurrent queries...`);

    const start = performance.now();

    await Promise.all(
      Array.from({ length: queryCount }, async (_, index) => {
        await prisma.$executeRaw`
        SELECT pg_sleep(1)
      `;

        console.log(`Query ${index + 1} completed`);
      }),
    );

    const duration = performance.now() - start;

    console.log(
      `All ${queryCount} queries completed in ${(duration / 1000).toFixed(
        2,
      )} seconds.`,
    );
  } catch (error) {
    console.error(`Pool test failed: ${error}`);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
})();
