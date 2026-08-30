import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
  const res = await prisma.sender.updateMany({ data: { etherealUser: null, etherealPassword: null } });
  console.log('Updated senders:', res.count);
}
run().catch(console.error).finally(() => prisma.$disconnect());
