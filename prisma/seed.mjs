import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL ?? "",
  }),
});

async function main() {
  const adminUser = await prisma.user.upsert({
    where: { email: "scheduler-admin@crushathletics.local" },
    update: {
      name: "Scheduler Admin",
      phone: "555-0100",
      role: UserRole.ADMIN,
    },
    create: {
      name: "Scheduler Admin",
      email: "scheduler-admin@crushathletics.local",
      phone: "555-0100",
      role: UserRole.ADMIN,
    },
  });

  const teams = [
    {
      id: "11111111-1111-1111-1111-111111111111",
      name: "Crush 15U",
      organization: "Crush Athletics",
      isCrushTeam: true,
    },
    {
      id: "22222222-2222-2222-2222-222222222222",
      name: "Crush 17U",
      organization: "Crush Athletics",
      isCrushTeam: true,
    },
    {
      id: "33333333-3333-3333-3333-333333333333",
      name: "Crush Select",
      organization: "Crush Athletics",
      isCrushTeam: true,
    },
  ];

  for (const team of teams) {
    await prisma.team.upsert({
      where: { id: team.id },
      update: {
        name: team.name,
        organization: team.organization,
        isCrushTeam: team.isCrushTeam,
      },
      create: team,
    });
  }

  const fields = [
    {
      name: "Montrose Field",
      location: "Montrose",
      priorityRank: 1,
      isActive: true,
    },
    {
      name: "Dieterich Baseball Field",
      location: "Dieterich",
      priorityRank: 2,
      isActive: true,
    },
    {
      name: "Dieterich Softball Field",
      location: "Dieterich",
      priorityRank: 3,
      isActive: true,
    },
    {
      name: "Dieterich T-Ball Field",
      location: "Dieterich",
      priorityRank: 4,
      isActive: true,
    },
  ];

  for (const field of fields) {
    await prisma.field.upsert({
      where: { name: field.name },
      update: field,
      create: field,
    });
  }

  const bookingTypes = [
    {
      code: "practice",
      name: "Practice",
      playDurationMinutes: 90,
      bufferAfterMinutes: 30,
      totalHoldMinutes: 120,
      priceCents: 7500,
      isExternalAllowed: true,
      isActive: true,
    },
    {
      code: "game",
      name: "Game",
      playDurationMinutes: 120,
      bufferAfterMinutes: 30,
      totalHoldMinutes: 150,
      priceCents: 10000,
      isExternalAllowed: true,
      isActive: true,
    },
  ];

  for (const bookingType of bookingTypes) {
    await prisma.bookingType.upsert({
      where: { code: bookingType.code },
      update: bookingType,
      create: bookingType,
    });
  }

  console.log(`Seeded admin user ${adminUser.email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
