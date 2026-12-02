import { prisma } from '../src/lib/prisma';

(async function () {
  try {
    const result = await prisma.idempotencyKey.deleteMany({
      where: {
        expiresAt: {
          lte: new Date(),
        },
      },
    });

    console.log(`Deleted ${result.count} expired idempotency records`);
  } catch (error) {
    console.error(`Idempotency cleanup failed: ${error}`);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
})();
