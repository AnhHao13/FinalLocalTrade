import { envConfig, PrismaService, HashingService } from 'src/shared/platform';
import { RoleName } from 'src/shared/foundation';
import { Logger } from '@nestjs/common';

const logger = new Logger('SeedScript');
const prismaService = new PrismaService();
const hashingService = new HashingService();

async function main() {
  const roleCount = await prismaService.role.count();
  if (roleCount > 0) {
    throw new Error(
      'Roles already exist. Aborting seeding to prevent duplicates.',
    );
  }

  const roles = await prismaService.role.createMany({
    data: [
      { name: RoleName.Admin, description: 'Administrator with full access' },
      {
        name: RoleName.Client,
        description: 'Regular client with limited access',
      },
      {
        name: RoleName.Seller,
        description: 'Seller with privileges to manage products',
      },
    ],
  });

  const adminRole = await prismaService.role.findFirstOrThrow({
    where: { name: RoleName.Admin },
  });

  const hashedPassword = await hashingService.hash(envConfig.ADMIN_PASSWORD);
  const adminUser = await prismaService.user.create({
    data: {
      email: envConfig.ADMIN_EMAIL,
      password: hashedPassword,
      name: envConfig.ADMIN_NAME,
      phoneNumber: envConfig.ADMIN_PHONE_NUMBER,
      roleId: adminRole.id,
    },
  });

  return {
    createdRoleCount: roles.count,
    adminUser,
  };
}

main()
  .then(({ adminUser, createdRoleCount }) => {
    logger.log(`Successfully seeded ${createdRoleCount} roles.`);
    logger.log(`Admin user created with email: ${adminUser.email}`);
    process.exit(0);
  })
  .catch((e) => {
    logger.error(e);
    process.exit(1);
  });
