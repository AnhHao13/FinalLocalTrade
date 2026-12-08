import { envConfig, PrismaService, HashingService } from 'src/shared/platform';
import { RoleName, UserStatus } from 'src/shared/foundation';
import { Logger } from '@nestjs/common';

const logger = new Logger('SeedScript');
const prismaService = new PrismaService();
const hashingService = new HashingService();

async function main() {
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
    skipDuplicates: true,
  });

  const adminRole = await prismaService.role.findFirstOrThrow({
    where: { name: RoleName.Admin },
  });

  const hashedPassword = await hashingService.hash(envConfig.ADMIN_PASSWORD);
  const adminUser = await prismaService.user.upsert({
    where: { email: envConfig.ADMIN_EMAIL },
    update: {},
    create: {
      email: envConfig.ADMIN_EMAIL,
      password: hashedPassword,
      name: envConfig.ADMIN_NAME,
      phoneNumber: envConfig.ADMIN_PHONE_NUMBER,
      roleId: adminRole.id,
      status: UserStatus.ACTIVE,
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
