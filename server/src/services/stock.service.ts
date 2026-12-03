import { z } from "zod";
import {
  ArchiveStockItemRequestSchema,
  CreateStockItemRequestSchema,
  StockItemEventSchema,
  StockItemEventsResponseSchema,
  StockItemSchema,
  StockItemsListResponseSchema,
  UpdateStockItemDataRequestSchema,
  ApiError,
  type ArchiveStockItemRequest,
  type CreateStockItemRequest,
  type StockItem as StockItemDto,
  type StockItemEvent as StockItemEventDto,
  type StockItemEventsResponse,
  type StockItemsListResponse,
  type UpdateStockItemDataRequest,
} from "@anasnejmi/press-stock-contracts";

import type { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../database/prisma.js";

const stockItemInclude = {
  createdBy: {
    select: { id: true, firstName: true, lastName: true },
  },
  updatedBy: {
    select: { id: true, firstName: true, lastName: true },
  },
  archivedBy: {
    select: { id: true, firstName: true, lastName: true },
  },
} satisfies Prisma.StockItemInclude;

type StockItemRow = Prisma.StockItemGetPayload<{
  include: typeof stockItemInclude;
}>;

const stockEventInclude = {
  actor: {
    select: { id: true, firstName: true, lastName: true },
  },
} satisfies Prisma.StockItemEventInclude;

type StockEventRow = Prisma.StockItemEventGetPayload<{
  include: typeof stockEventInclude;
}>;

function toIso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function toStockItemDto(item: StockItemRow): StockItemDto {
  return StockItemSchema.parse({
    id: item.id,
    reference: item.reference,
    title: item.title,
    category: item.category,
    quantity: item.quantity,
    coverUrl: item.coverUrl,
    createdAt: item.createdAt.toISOString(),
    createdBy: item.createdBy,
    updatedAt: toIso(item.updatedAt),
    updatedBy: item.updatedBy,
    archivedAt: toIso(item.archivedAt),
    archivedBy: item.archivedBy,
    archiveReasonCode: item.archiveReasonCode,
    archiveReasonText: item.archiveReasonText,
    archivedQuantity: item.archivedQuantity,
  });
}

/**
 * The item's title/reference/category come from the event snapshot columns.
 * They must never be read from the live StockItem relation: that row can be
 * renamed later and would rewrite the apparent past in the history screen.
 */
function toStockEventDto(event: StockEventRow): StockItemEventDto {
  return StockItemEventSchema.parse({
    id: event.id,
    itemId: event.itemId,
    item: {
      id: event.itemId,
      title: event.itemTitle,
      reference: event.itemReference,
      category: event.itemCategory,
    },
    type: event.type,
    actor: event.actor,
    quantityBefore: event.quantityBefore,
    quantityAfter: event.quantityAfter,
    quantityDelta: event.quantityDelta,
    referenceBefore: event.referenceBefore,
    referenceAfter: event.referenceAfter,
    titleBefore: event.titleBefore,
    titleAfter: event.titleAfter,
    categoryBefore: event.categoryBefore,
    categoryAfter: event.categoryAfter,
    reasonCode: event.reasonCode,
    reasonText: event.reasonText,
    createdAt: event.createdAt.toISOString(),
  });
}

function parseItemId(value: string): string {
  const parsed = z.string().uuid().safeParse(value);
  if (!parsed.success) throw ApiError.notFound();
  return parsed.data;
}

function isPrismaUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

function throwIfMissing<T>(value: T | null): T {
  if (value === null) throw ApiError.notFound();
  return value;
}

export async function listActiveStockItems(): Promise<StockItemsListResponse> {
  const [rows, total] = await Promise.all([
    prisma.stockItem.findMany({
      where: { archivedAt: null },
      include: stockItemInclude,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    prisma.stockItem.count({ where: { archivedAt: null } }),
  ]);

  return StockItemsListResponseSchema.parse({
    items: rows.map(toStockItemDto),
    total,
  });
}

export async function listArchivedStockItems(): Promise<StockItemsListResponse> {
  const [rows, total] = await Promise.all([
    prisma.stockItem.findMany({
      where: { archivedAt: { not: null } },
      include: stockItemInclude,
      orderBy: [{ archivedAt: "desc" }, { id: "desc" }],
    }),
    prisma.stockItem.count({ where: { archivedAt: { not: null } } }),
  ]);

  return StockItemsListResponseSchema.parse({
    items: rows.map(toStockItemDto),
    total,
  });
}

export async function listStockItemEvents(): Promise<StockItemEventsResponse> {
  const [rows, total] = await Promise.all([
    prisma.stockItemEvent.findMany({
      include: stockEventInclude,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    prisma.stockItemEvent.count(),
  ]);

  return StockItemEventsResponseSchema.parse({
    events: rows.map(toStockEventDto),
    total,
  });
}

export async function createStockItem(
  actorId: string,
  rawInput: unknown,
): Promise<StockItemDto> {
  const input: CreateStockItemRequest = CreateStockItemRequestSchema.parse(rawInput);
  const now = new Date();

  try {
    const created = await prisma.stockItem.create({
      data: {
        reference: input.reference,
        title: input.title,
        category: input.category,
        quantity: input.initialQuantity,
        coverUrl: null,
        createdAt: now,
        createdBy: { connect: { id: actorId } },
        events: {
          create: {
            type: "CREATED",
            actor: { connect: { id: actorId } },

            // Immutable item snapshot at creation time.
            itemTitle: input.title,
            itemReference: input.reference,
            itemCategory: input.category,

            quantityBefore: null,
            quantityAfter: input.initialQuantity,
            quantityDelta: input.initialQuantity,

            referenceBefore: null,
            referenceAfter: null,
            titleBefore: null,
            titleAfter: null,
            categoryBefore: null,
            categoryAfter: null,

            reasonCode: null,
            reasonText: null,
            createdAt: now,
          },
        },
      },
      include: stockItemInclude,
    });

    return toStockItemDto(created);
  } catch (error) {
    if (isPrismaUniqueConstraintError(error)) throw ApiError.conflict();
    throw error;
  }
}

/**
 * Updates reference, title, optional category and quantity as one audited operation.
 * Only changed fields receive before/after values in the event.
 * The stock update and audit event are committed atomically.
 */
export async function updateStockItemData(
  actorId: string,
  rawItemId: string,
  rawInput: unknown,
): Promise<StockItemDto> {
  const itemId = parseItemId(rawItemId);
  const input: UpdateStockItemDataRequest = UpdateStockItemDataRequestSchema.parse(rawInput);
  const now = new Date();

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const current = throwIfMissing(await tx.stockItem.findUnique({
        where: { id: itemId },
        select: {
          id: true,
          reference: true,
          title: true,
          category: true,
          quantity: true,
          archivedAt: true,
        },
      }));

      if (current.archivedAt) throw ApiError.conflict();

      const referenceChanged = current.reference !== input.reference;
      const titleChanged = current.title !== input.title;
      const nextCategory = input.category === undefined ? current.category : input.category;
      const categoryChanged = current.category !== nextCategory;
      const quantityChanged = current.quantity !== input.newQuantity;

      if (!referenceChanged && !titleChanged && !categoryChanged && !quantityChanged) {
        throw ApiError.conflict();
      }

      // Optimistic concurrency guard: fail if any of the values used to build
      // this update changed after the initial read.
      const result = await tx.stockItem.updateMany({
        where: {
          id: itemId,
          reference: current.reference,
          title: current.title,
          category: current.category,
          quantity: current.quantity,
          archivedAt: null,
        },
        data: {
          reference: input.reference,
          title: input.title,
          category: nextCategory,
          quantity: input.newQuantity,
          updatedAt: now,
          updatedById: actorId,
        },
      });

      if (result.count !== 1) throw ApiError.conflict();

      await tx.stockItemEvent.create({
        data: {
          item: { connect: { id: itemId } },
          actor: { connect: { id: actorId } },
          type: "DATA_MODIFIED",

          // Snapshot is the article identity AFTER this operation.
          itemTitle: input.title,
          itemReference: input.reference,
          itemCategory: nextCategory,

          // Quantity fields are null when quantity itself did not change.
          quantityBefore: quantityChanged ? current.quantity : null,
          quantityAfter: quantityChanged ? input.newQuantity : null,
          quantityDelta: quantityChanged ? input.newQuantity - current.quantity : null,

          referenceBefore: referenceChanged ? current.reference : null,
          referenceAfter: referenceChanged ? input.reference : null,
          titleBefore: titleChanged ? current.title : null,
          titleAfter: titleChanged ? input.title : null,
          categoryBefore: categoryChanged ? current.category : null,
          categoryAfter: categoryChanged ? nextCategory : null,

          reasonCode: input.reasonCode,
          reasonText: input.reasonText ?? null,
          createdAt: now,
        },
      });

      return tx.stockItem.findUnique({
        where: { id: itemId },
        include: stockItemInclude,
      });
    });

    return toStockItemDto(throwIfMissing(updated));
  } catch (error) {
    if (isPrismaUniqueConstraintError(error)) throw ApiError.conflict();
    throw error;
  }
}

export async function archiveStockItem(
  actorId: string,
  rawItemId: string,
  rawInput: unknown,
): Promise<StockItemDto> {
  const itemId = parseItemId(rawItemId);
  const input: ArchiveStockItemRequest = ArchiveStockItemRequestSchema.parse(rawInput);
  const now = new Date();

  const archived = await prisma.$transaction(async (tx) => {
    const current = throwIfMissing(await tx.stockItem.findUnique({
      where: { id: itemId },
      select: {
        id: true,
        reference: true,
        title: true,
        category: true,
        quantity: true,
        archivedAt: true,
      },
    }));

    if (current.archivedAt) throw ApiError.conflict();

    const quantityBeforeArchive = current.quantity;
    const result = await tx.stockItem.updateMany({
      where: {
        id: itemId,
        reference: current.reference,
        title: current.title,
        category: current.category,
        quantity: quantityBeforeArchive,
        archivedAt: null,
      },
      data: {
        // Preserve the last active quantity for restoration from the archive.
        archivedQuantity: quantityBeforeArchive,
        quantity: 0,
        archivedAt: now,
        archivedById: actorId,
        archiveReasonCode: input.reasonCode,
        archiveReasonText: input.reasonText ?? null,
      },
    });

    if (result.count !== 1) throw ApiError.conflict();

    await tx.stockItemEvent.create({
      data: {
        item: { connect: { id: itemId } },
        actor: { connect: { id: actorId } },
        type: "ARCHIVED",

        itemTitle: current.title,
        itemReference: current.reference,
        itemCategory: current.category,

        quantityBefore: quantityBeforeArchive,
        quantityAfter: 0,
        quantityDelta: -quantityBeforeArchive,

        referenceBefore: null,
        referenceAfter: null,
        titleBefore: null,
        titleAfter: null,
        categoryBefore: null,
        categoryAfter: null,

        reasonCode: input.reasonCode,
        reasonText: input.reasonText ?? null,
        createdAt: now,
      },
    });

    return tx.stockItem.findUnique({
      where: { id: itemId },
      include: stockItemInclude,
    });
  });

  return toStockItemDto(throwIfMissing(archived));
}

export async function restoreStockItem(
  actorId: string,
  rawItemId: string,
): Promise<StockItemDto> {
  const itemId = parseItemId(rawItemId);
  const now = new Date();

  const restored = await prisma.$transaction(async (tx) => {
    const current = throwIfMissing(await tx.stockItem.findUnique({
      where: { id: itemId },
      select: {
        id: true,
        reference: true,
        title: true,
        category: true,
        quantity: true,
        archivedQuantity: true,
        archivedAt: true,
        archiveReasonCode: true,
        archiveReasonText: true,
      },
    }));

    if (!current.archivedAt) throw ApiError.conflict();
    if (current.quantity !== 0 || current.archivedQuantity === null) {
      throw ApiError.conflict();
    }

    const quantityToRestore = current.archivedQuantity;
    const result = await tx.stockItem.updateMany({
      where: {
        id: itemId,
        archivedAt: { not: null },
        quantity: 0,
        archivedQuantity: quantityToRestore,
      },
      data: {
        quantity: quantityToRestore,
        archivedQuantity: null,
        archivedAt: null,
        archivedById: null,
        archiveReasonCode: null,
        archiveReasonText: null,
      },
    });

    if (result.count !== 1) throw ApiError.conflict();

    await tx.stockItemEvent.create({
      data: {
        item: { connect: { id: itemId } },
        actor: { connect: { id: actorId } },
        type: "RESTORED",

        itemTitle: current.title,
        itemReference: current.reference,
        itemCategory: current.category,

        quantityBefore: 0,
        quantityAfter: quantityToRestore,
        quantityDelta: quantityToRestore,

        referenceBefore: null,
        referenceAfter: null,
        titleBefore: null,
        titleAfter: null,
        categoryBefore: null,
        categoryAfter: null,

        // Archive metadata is cleared on the item. The restoration event is
        // its own operation and intentionally has no archive reason.
        reasonCode: null,
        reasonText: null,
        createdAt: now,
      },
    });

    return tx.stockItem.findUnique({
      where: { id: itemId },
      include: stockItemInclude,
    });
  });

  return toStockItemDto(throwIfMissing(restored));
}
