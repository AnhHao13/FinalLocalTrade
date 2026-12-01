import dotenv from 'dotenv';
import { PrismaService } from 'src/shared/platform';
import { Logger } from '@nestjs/common';

dotenv.config();

const logger = new Logger('CleanupScript');
const prismaService = new PrismaService();

/**
 * List of models to retain during cleanup.
 * Add model names to prevent their data from being deleted.
 */
const MODELS_TO_KEEP: string[] = [];

/**
 * List of models to delete during cleanup.
 * If empty, all models except those in MODELS_TO_KEEP will be cleaned.
 */
const MODELS_TO_DELETE: string[] = ['User', 'Role'];

async function main() {
  logger.log(`NODE_ENV: ${process.env.NODE_ENV || 'development'}`);
  logger.log(`DB: ${process.env.DATABASE_URL?.split('?')[0] || 'N/A'}...`);

  if (!process.env.DATABASE_URL) {
    logger.error('DATABASE_URL not set');
    process.exit(1);
  }

  try {
    await prismaService.onModuleInit?.();

    const allModels = Object.keys(prismaService).filter(
      (key) =>
        key[0].toLowerCase() === key[0] &&
        typeof (prismaService as any)[key] === 'object' &&
        typeof (prismaService as any)[key].deleteMany === 'function',
    );

    let modelsToClean: string[] = [];

    if (MODELS_TO_DELETE.length > 0) {
      modelsToClean = MODELS_TO_DELETE.filter((model) =>
        allModels.includes(model.charAt(0).toLowerCase() + model.slice(1)),
      );
    } else {
      modelsToClean = allModels.filter(
        (model) => !MODELS_TO_KEEP.map((m) => m.toLowerCase()).includes(model),
      );
    }

    if (modelsToClean.length === 0) {
      logger.warn('Không có model nào cần xóa theo config.');
      return;
    }

    logger.log(`Deleting data from ${modelsToClean.length} model(s):`);
    modelsToClean.forEach((model) => logger.log(`- ${model}`));

    // Remove data from each selected model
    for (const model of modelsToClean) {
      const prismaModel = (prismaService as any)[model];
      await prismaModel.deleteMany({});
      logger.log(`Cleared ${model}`);
    }

    logger.log(
      'Cleanup completed successfully! All specified data has been removed.',
    );
  } catch (error: any) {
    logger.error('Cleanup failed:', error.message || error);
    process.exit(1);
  } finally {
    await prismaService.onModuleDestroy?.();
  }
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((e) => {
    logger.error('Unexpected error:', e);
    process.exit(1);
  });
