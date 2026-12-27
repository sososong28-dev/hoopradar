import { PrismaClient } from "@prisma/client";
import { resetDemoData } from "../src/lib/sample-data";

const prisma = new PrismaClient();

resetDemoData(prisma)
  .then(async () => {
    console.log("HoopRadar 示例数据已写入。");
  })
  .catch(async (error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
