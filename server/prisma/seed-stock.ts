import {
  type ArchiveReason,
  type DataModificationReason,
  type StockItemEventType,
} from "@anasnejmi/press-stock-contracts";

import type { Prisma } from "../src/generated/prisma/client.js";

import { prisma } from "../src/database/prisma.js";

const DEMO_REFERENCE_PREFIX = "DEMO-";
const ACTIVE_ITEM_COUNT = 100;
const ARCHIVED_ITEM_COUNT = 20;

const RESET_STOCK_FLAGS = new Set(["--reset-stock-data", "--reset-stock"]);
const HELP_FLAGS = new Set(["--help", "-h"]);

const categories = [
  "Actualité",
  "Culture",
  "Sciences",
  "Histoire",
  "Nature",
  "Cuisine",
  "Maison",
  "Automobile",
  "Loisirs",
  "Jeunesse",
] as const;

const publicationTitles = [
  "Regards sur le monde",
  "Science et découvertes",
  "Histoire illustrée",
  "Cuisine des saisons",
  "La maison pratique",
  "Voyages et horizons",
  "Nature et animaux",
  "Le monde automobile",
  "Culture et patrimoine",
  "Les grands reportages",
  "L'atelier créatif",
  "Santé au quotidien",
  "Les mystères de l'univers",
  "Jardin et paysages",
  "Saveurs de nos régions",
  "Architecture contemporaine",
  "Les petits explorateurs",
  "Photographie passion",
  "Sciences humaines",
  "Histoire des civilisations",
  "Sports et aventures",
  "Évasion et voyages",
  "Arts et collections",
  "Planète découverte",
  "La revue des énigmes",
] as const;

const archiveReasons: readonly ArchiveReason[] = [
  "RETURN_COMPLETED",
  "TOO_OLD",
  "FORGOT_TO_RETURN",
  "RETURNED_TO_SHELF",
  "CREATED_IN_ERROR",
  "OTHER",
];

// Les retours au distributeur sont gérés par le workflow d’archivage.
const dataModificationReasons: readonly DataModificationReason[] = [
  "RETURNED_TO_SHELF",
  "CORRECTION",
  "OTHER",
];

type SeedEvent = {
  type: StockItemEventType;
  actorId: string;

  // Immutable item identity at the moment this event occurred.
  itemTitle: string;
  itemReference: string;
  itemCategory: string | null;

  quantityBefore: number | null;
  quantityAfter: number | null;
  quantityDelta: number | null;

  referenceBefore: string | null;
  referenceAfter: string | null;
  titleBefore: string | null;
  titleAfter: string | null;
  categoryBefore: string | null;
  categoryAfter: string | null;

  reasonCode: ArchiveReason | DataModificationReason | null;
  reasonText: string | null;
  createdAt: Date;
};

type SeedItem = {
  reference: string;
  title: string;
  category: string;
  quantity: number;
  archivedQuantity: number | null;
  coverUrl: string;
  createdAt: Date;
  createdById: string;
  updatedAt: Date | null;
  updatedById: string | null;
  archivedAt: Date | null;
  archivedById: string | null;
  archiveReasonCode: ArchiveReason | null;
  archiveReasonText: string | null;
  events: SeedEvent[];
};

type SeedEventDetails = {
  type: StockItemEventType;
  actorId: string;
  createdAt: Date;
  quantityBefore?: number | null;
  quantityAfter?: number | null;
  quantityDelta?: number | null;
  referenceBefore?: string | null;
  referenceAfter?: string | null;
  titleBefore?: string | null;
  titleAfter?: string | null;
  categoryBefore?: string | null;
  categoryAfter?: string | null;
  reasonCode?: ArchiveReason | DataModificationReason | null;
  reasonText?: string | null;
};

type SeedOptions = {
  resetStockData: boolean;
  help: boolean;
};

function parseOptions(args: string[]): SeedOptions {
  const knownFlags = new Set([
    ...RESET_STOCK_FLAGS,
    ...HELP_FLAGS,
  ]);
  const unknownFlags = args.filter((arg) => !knownFlags.has(arg));

  if (unknownFlags.length > 0) {
    throw new Error(
      `Option(s) inconnue(s): ${unknownFlags.join(", ")}\nUtilisez --help pour afficher les options disponibles.`,
    );
  }

  return {
    resetStockData: args.some((arg) => RESET_STOCK_FLAGS.has(arg)),
    help: args.some((arg) => HELP_FLAGS.has(arg)),
  };
}

function printHelp(): void {
  console.info(`\nPressStock — seed des articles de démonstration\n
Usage:
  npx tsx prisma/seed-stock.ts
  npx tsx prisma/seed-stock.ts --reset-stock-data

Options:
  --reset-stock-data, --reset-stock
      Supprime TOUS les articles du stock actif et des archives, ainsi que
      TOUS les événements d'historique associés, puis recrée les données de démo.
      Les utilisateurs et les sessions ne sont pas supprimés.

  --help, -h
      Affiche cette aide.

Sans option de réinitialisation, seuls les articles de démonstration dont la
référence commence par "${DEMO_REFERENCE_PREFIX}" et leurs événements sont remplacés.
`);
}

function daysAfter(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function actorAt(actors: Array<{ id: string }>, index: number): string {
  const actor = actors[index % actors.length];
  if (!actor) {
    throw new Error("Unable to select a seed actor.");
  }
  return actor.id;
}

function makeEvent(
  itemSnapshot: { title: string; reference: string; category: string | null },
  details: SeedEventDetails,
): SeedEvent {
  return {
    type: details.type,
    actorId: details.actorId,
    itemTitle: itemSnapshot.title,
    itemReference: itemSnapshot.reference,
    itemCategory: itemSnapshot.category,
    quantityBefore: details.quantityBefore ?? null,
    quantityAfter: details.quantityAfter ?? null,
    quantityDelta: details.quantityDelta ?? null,
    referenceBefore: details.referenceBefore ?? null,
    referenceAfter: details.referenceAfter ?? null,
    titleBefore: details.titleBefore ?? null,
    titleAfter: details.titleAfter ?? null,
    categoryBefore: details.categoryBefore ?? null,
    categoryAfter: details.categoryAfter ?? null,
    reasonCode: details.reasonCode ?? null,
    reasonText: details.reasonText ?? null,
    createdAt: details.createdAt,
  };
}

function makeSeedItem(
  index: number,
  actors: Array<{ id: string }>,
): SeedItem {
  const isArchivedAtEnd = index >= ACTIVE_ITEM_COUNT;
  const isRestoredDemo = !isArchivedAtEnd && index % 20 === 0;
  const initialQuantity = 2 + (index % 14);
  const createdAt = daysAgo(150 - (index % 100));
  const titleBase = publicationTitles[index % publicationTitles.length]!;
  const edition = Math.floor(index / publicationTitles.length) + 1;

  const originalTitle = `${titleBase} — Édition ${edition.toString().padStart(2, "0")}`;
  const originalReference = `${DEMO_REFERENCE_PREFIX}${(index + 1).toString().padStart(4, "0")}`;
  const category = categories[index % categories.length]!;

  const createdById = actorAt(actors, index);
  const changedById = actorAt(actors, index + 1);
  const archivedById = actorAt(actors, index + 2);
  const restoredById = actorAt(actors, index + 3);

  const events: SeedEvent[] = [
    makeEvent(
      { title: originalTitle, reference: originalReference, category },
      {
        type: "CREATED",
        actorId: createdById,
        quantityBefore: null,
        quantityAfter: initialQuantity,
        quantityDelta: initialQuantity,
        createdAt,
      },
    ),
  ];

  let title = originalTitle;
  let reference = originalReference;
  let quantity = initialQuantity;
  let updatedAt: Date | null = null;
  let updatedById: string | null = null;

  // Seed the current DATA_MODIFIED contract: immutable post-change identity
  // plus explicit before/after values for fields that actually changed.
  if (index % 4 === 0) {
    const changedAt = daysAfter(createdAt, 1);
    const nextQuantity = quantity + 2;
    const nextTitle = index % 8 === 0 ? `${title} — Version révisée` : title;
    const nextReference = index % 12 === 0 ? `${reference}-R` : reference;

    const titleChanged = nextTitle !== title;
    const referenceChanged = nextReference !== reference;
    const selectedDataModificationReason =
      dataModificationReasons[Math.floor(index / 4) % dataModificationReasons.length]!;
    const selectedDataModificationReasonText = selectedDataModificationReason === "OTHER"
      ? "Modification effectuée pour une raison spécifique de démonstration."
      : null;

    events.push(
      makeEvent(
        { title: nextTitle, reference: nextReference, category },
        {
          type: "DATA_MODIFIED",
          actorId: changedById,
          quantityBefore: quantity,
          quantityAfter: nextQuantity,
          quantityDelta: nextQuantity - quantity,
          referenceBefore: referenceChanged ? reference : null,
          referenceAfter: referenceChanged ? nextReference : null,
          titleBefore: titleChanged ? title : null,
          titleAfter: titleChanged ? nextTitle : null,
          reasonCode: selectedDataModificationReason,
          reasonText: selectedDataModificationReasonText,
          createdAt: changedAt,
        },
      ),
    );

    title = nextTitle;
    reference = nextReference;
    quantity = nextQuantity;
    updatedAt = changedAt;
    updatedById = changedById;
  }

  let archivedAt: Date | null = null;
  let finalArchivedById: string | null = null;
  let archivedQuantity: number | null = null;
  let archiveReasonCode: ArchiveReason | null = null;
  let archiveReasonText: string | null = null;

  if (isArchivedAtEnd || isRestoredDemo) {
    const archiveDate = daysAfter(createdAt, 4);
    const quantityAtArchive = quantity;

    // Every archive event uses one of the currently supported archive reasons.
    // Restoration is a separate event and does not have an archive reason code.
    const selectedArchiveReason = archiveReasons[index % archiveReasons.length]!;

    const selectedArchiveReasonText = selectedArchiveReason === "OTHER"
      ? "Article retiré du stock pour une raison spécifique de démonstration."
      : null;

    // Archiving now saves the quantity directly; it is not preceded by a
    // DATA_MODIFIED event that artificially reduces the stock to zero.
    events.push(
      makeEvent(
        { title, reference, category },
        {
          type: "ARCHIVED",
          actorId: archivedById,
          quantityBefore: quantityAtArchive,
          quantityAfter: 0,
          quantityDelta: -quantityAtArchive,
          reasonCode: selectedArchiveReason,
          reasonText: selectedArchiveReasonText,
          createdAt: archiveDate,
        },
      ),
    );

    if (isRestoredDemo) {
      const restoredAt = daysAfter(archiveDate, 2);
      events.push(
        makeEvent(
          { title, reference, category },
          {
            type: "RESTORED",
            actorId: restoredById,
            quantityBefore: 0,
            quantityAfter: quantityAtArchive,
            quantityDelta: quantityAtArchive,
            // Restoring clears archive metadata; the RESTORED event itself
            // has no reasonCode or reasonText.
            createdAt: restoredAt,
          },
        ),
      );
      // Final state is active again. Keep the two audit events, but do not
      // retain archivedAt, archivedById, archivedQuantity or archive reasons.
      // quantity remains the value restored from quantityAtArchive.
    } else {
      archivedAt = archiveDate;
      finalArchivedById = archivedById;
      archivedQuantity = quantityAtArchive;
      archiveReasonCode = selectedArchiveReason;
      archiveReasonText = selectedArchiveReasonText;
      quantity = 0;
    }
  }

  const coverText = encodeURIComponent(`PressStock ${index + 1}`);

  return {
    reference,
    title,
    category,
    quantity,
    archivedQuantity,
    coverUrl: `https://placehold.co/240x360/png?text=${coverText}`,
    createdAt,
    createdById,
    updatedAt,
    updatedById,
    archivedAt,
    archivedById: finalArchivedById,
    archiveReasonCode,
    archiveReasonText,
    events,
  };
}

async function replaceDemoItems(
  seedItems: SeedItem[],
): Promise<{ deletedItems: number; deletedEvents: number }> {
  return prisma.$transaction(
    async (tx) => {
      const existingDemoItems = await tx.stockItem.findMany({
        where: { reference: { startsWith: DEMO_REFERENCE_PREFIX } },
        select: { id: true },
      });
      const existingDemoIds = existingDemoItems.map((item) => item.id);

      let deletedEvents = 0;
      let deletedItems = 0;

      if (existingDemoIds.length > 0) {
        // Delete dependent events first because StockItemEvent.item uses RESTRICT.
        const deletedEventResult = await tx.stockItemEvent.deleteMany({
          where: { itemId: { in: existingDemoIds } },
        });
        deletedEvents = deletedEventResult.count;

        const deletedItemResult = await tx.stockItem.deleteMany({
          where: { id: { in: existingDemoIds } },
        });
        deletedItems = deletedItemResult.count;
      }

      await createSeedItems(tx, seedItems);
      return { deletedItems, deletedEvents };
    },
    { maxWait: 10_000, timeout: 60_000 },
  );
}

async function resetAllStockDataAndSeed(
  seedItems: SeedItem[],
): Promise<{ deletedItems: number; deletedEvents: number }> {
  return prisma.$transaction(
    async (tx) => {
      // This is intentionally global within the stock domain. It clears active
      // stock, archived stock and every history/event row, but not users/sessions.
      const deletedEventResult = await tx.stockItemEvent.deleteMany({});
      const deletedItemResult = await tx.stockItem.deleteMany({});

      await createSeedItems(tx, seedItems);
      return {
        deletedItems: deletedItemResult.count,
        deletedEvents: deletedEventResult.count,
      };
    },
    { maxWait: 10_000, timeout: 60_000 },
  );
}

async function createSeedItems(
  tx: Prisma.TransactionClient,
  seedItems: SeedItem[],
): Promise<void> {
  for (const item of seedItems) {
    const {
      createdById,
      updatedById,
      archivedById,
      events,
      ...itemFields
    } = item;

    await tx.stockItem.create({
      data: {
        ...itemFields,
        createdBy: { connect: { id: createdById } },
        ...(updatedById
          ? { updatedBy: { connect: { id: updatedById } } }
          : {}),
        ...(archivedById
          ? { archivedBy: { connect: { id: archivedById } } }
          : {}),
        events: {
          create: events.map((event) => {
            const { actorId, ...eventFields } = event;
            return {
              ...eventFields,
              actor: { connect: { id: actorId } },
            };
          }),
        },
      },
    });
  }
}

async function main(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const actors = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });

  if (actors.length === 0) {
    throw new Error(
      "No active users found. Create at least one PressStock user before running the stock seed.",
    );
  }

  const seedItems = Array.from(
    { length: ACTIVE_ITEM_COUNT + ARCHIVED_ITEM_COUNT },
    (_, index) => makeSeedItem(index, actors),
  );
  const expectedEventCount = seedItems.reduce(
    (sum, item) => sum + item.events.length,
    0,
  );

  const deletionSummary = options.resetStockData
    ? await resetAllStockDataAndSeed(seedItems)
    : await replaceDemoItems(seedItems);

  const activeCount = seedItems.filter((item) => item.archivedAt === null).length;
  const archivedCount = seedItems.filter((item) => item.archivedAt !== null).length;
  const modeLabel = options.resetStockData
    ? "réinitialisation complète du domaine stock"
    : "remplacement des données DEMO uniquement";

  console.info(
    [
      `PressStock seed terminé (${modeLabel}).`,
      `Articles supprimés : ${deletionSummary.deletedItems}.`,
      `Événements supprimés : ${deletionSummary.deletedEvents}.`,
      `Articles actifs créés : ${activeCount}.`,
      `Articles archivés créés : ${archivedCount}.`,
      `Événements d'historique créés : ${expectedEventCount}.`,
      "Les utilisateurs et les sessions ont été conservés.",
    ].join("\n"),
  );
}

main()
  .catch((error: unknown) => {
    console.error("PressStock demo seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
