import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { categories, exercises } from "./seed-data";

async function main() {
  const categoryMap = new Map<string, string>();

  for (const name of categories) {
    const category = await prisma.exerciseCategory.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    categoryMap.set(name, category.id);
  }

  for (const ex of exercises) {
    const categoryId = categoryMap.get(ex.category);
    const existing = await prisma.exercise.findFirst({
      where: { name: ex.name },
    });
    if (existing) continue;

    await prisma.exercise.create({
      data: {
        name: ex.name,
        categoryId,
        muscleGroups: ex.muscleGroups,
        equipment: ex.equipment,
      },
    });
  }

  console.log(`Seeded ${categories.length} categories and ${exercises.length} exercises.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
