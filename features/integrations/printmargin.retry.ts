import type { CrmSyncStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  syncCustomRequestWithPrintMargin,
  syncOrderWithPrintMargin
} from "./printmargin.sync";

const DEFAULT_RETRY_LIMIT_PER_ENTITY = 20;
const DEFAULT_PENDING_STALE_MS = 15 * 60 * 1000;
const MAX_RETRY_LIMIT_PER_ENTITY = 100;

type RetryCandidate = {
  crmSyncStatus: CrmSyncStatus;
  id: string;
  updatedAt: Date;
};

type RetrySyncResult = {
  crmExternalId: string | null;
  crmSyncError: string | null;
  crmSyncStatus: CrmSyncStatus;
  id: string;
};

type RetryCandidateSearch = {
  limit: number;
  staleBefore: Date;
};

export type PrintMarginRetryDependencies = {
  findRetryableCustomRequests(
    search: RetryCandidateSearch
  ): Promise<RetryCandidate[]>;
  findRetryableOrders(search: RetryCandidateSearch): Promise<RetryCandidate[]>;
  log(message: string, details?: unknown): void;
  syncCustomRequest(requestId: string): Promise<RetrySyncResult>;
  syncOrder(orderId: string): Promise<RetrySyncResult>;
};

export type PrintMarginRetryOptions = {
  limitPerEntity?: number;
  now?: Date;
  pendingStaleMs?: number;
};

type RetryItemResult = {
  afterStatus?: CrmSyncStatus;
  beforeStatus: CrmSyncStatus;
  crmExternalId?: string | null;
  error?: string;
  id: string;
  ok: boolean;
};

type RetryEntitySummary = {
  failed: number;
  found: number;
  results: RetryItemResult[];
  retried: number;
};

function normalizeRetryLimit(value: number | undefined) {
  if (!value || !Number.isFinite(value)) {
    return DEFAULT_RETRY_LIMIT_PER_ENTITY;
  }

  return Math.min(
    Math.max(Math.trunc(value), 1),
    MAX_RETRY_LIMIT_PER_ENTITY
  );
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown retry error.";
}

export function getPendingStaleBefore(
  now: Date,
  pendingStaleMs = DEFAULT_PENDING_STALE_MS
) {
  return new Date(now.getTime() - pendingStaleMs);
}

export function getRetryableCrmSyncWhere(staleBefore: Date) {
  return {
    OR: [
      {
        crmSyncStatus: "FAILED" as const
      },
      {
        crmSyncStatus: "PENDING" as const,
        updatedAt: {
          lte: staleBefore
        }
      }
    ]
  };
}

async function findRetryableOrders({
  limit,
  staleBefore
}: RetryCandidateSearch) {
  return prisma.order.findMany({
    orderBy: {
      updatedAt: "asc"
    },
    select: {
      crmSyncStatus: true,
      id: true,
      updatedAt: true
    },
    take: limit,
    where: getRetryableCrmSyncWhere(staleBefore)
  });
}

async function findRetryableCustomRequests({
  limit,
  staleBefore
}: RetryCandidateSearch) {
  return prisma.customModelRequest.findMany({
    orderBy: {
      updatedAt: "asc"
    },
    select: {
      crmSyncStatus: true,
      id: true,
      updatedAt: true
    },
    take: limit,
    where: getRetryableCrmSyncWhere(staleBefore)
  });
}

const defaultPrintMarginRetryDependencies: PrintMarginRetryDependencies = {
  findRetryableCustomRequests,
  findRetryableOrders,
  log(message, details) {
    console.info(message, details);
  },
  syncCustomRequest: syncCustomRequestWithPrintMargin,
  syncOrder: syncOrderWithPrintMargin
};

async function retryCandidates(
  candidates: RetryCandidate[],
  sync: (id: string) => Promise<RetrySyncResult>
): Promise<RetryEntitySummary> {
  const results: RetryItemResult[] = [];

  for (const candidate of candidates) {
    try {
      const syncResult = await sync(candidate.id);

      results.push({
        afterStatus: syncResult.crmSyncStatus,
        beforeStatus: candidate.crmSyncStatus,
        crmExternalId: syncResult.crmExternalId,
        id: candidate.id,
        ok: syncResult.crmSyncStatus !== "FAILED"
      });
    } catch (error) {
      results.push({
        beforeStatus: candidate.crmSyncStatus,
        error: getErrorMessage(error),
        id: candidate.id,
        ok: false
      });
    }
  }

  return {
    failed: results.filter((result) => !result.ok).length,
    found: candidates.length,
    results,
    retried: results.length
  };
}

export async function retryPrintMarginSync(
  options: PrintMarginRetryOptions = {},
  dependencies = defaultPrintMarginRetryDependencies
) {
  const now = options.now ?? new Date();
  const limitPerEntity = normalizeRetryLimit(options.limitPerEntity);
  const staleBefore = getPendingStaleBefore(now, options.pendingStaleMs);

  dependencies.log("[PrintMargin retry] Started", {
    limitPerEntity,
    staleBefore: staleBefore.toISOString()
  });

  const [orders, customRequests] = await Promise.all([
    dependencies.findRetryableOrders({
      limit: limitPerEntity,
      staleBefore
    }),
    dependencies.findRetryableCustomRequests({
      limit: limitPerEntity,
      staleBefore
    })
  ]);

  const [orderSummary, customRequestSummary] = await Promise.all([
    retryCandidates(orders, dependencies.syncOrder),
    retryCandidates(customRequests, dependencies.syncCustomRequest)
  ]);

  const summary = {
    checkedAt: now.toISOString(),
    customRequests: customRequestSummary,
    limitPerEntity,
    orders: orderSummary,
    staleBefore: staleBefore.toISOString()
  };

  dependencies.log("[PrintMargin retry] Finished", summary);

  return summary;
}

export function isPrintMarginRetryRequestAuthorized(
  authorizationHeader: string | null,
  env: Record<string, string | undefined> = process.env
) {
  const secret = env.CRON_SECRET?.trim();

  if (!secret || !authorizationHeader) {
    return false;
  }

  const [scheme, token] = authorizationHeader.trim().split(/\s+/, 2);

  return scheme === "Bearer" && token === secret;
}
