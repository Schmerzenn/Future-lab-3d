import {
  type PrintMarginCustomRequestPayload,
  type PrintMarginEntityType,
  type PrintMarginIntegrationMode,
  type PrintMarginOrderPayload,
  type PrintMarginPayload,
  type PrintMarginSendResult
} from "./printmargin.types";

type PrintMarginClientConfig = {
  apiKey?: string;
  baseUrl?: string;
  mode: PrintMarginIntegrationMode;
  timeoutMs?: number;
};

const LIVE_ENDPOINTS: Record<PrintMarginEntityType, string> = {
  custom_request: "/integrations/shop/custom-requests/",
  order: "/integrations/shop/orders/"
};
const PRINTMARGIN_REQUEST_TIMEOUT_MS = 5000;

function normalizeBaseUrl(value: string | undefined) {
  return value?.trim().replace(/\/+$/, "") || undefined;
}

function parseMode(value: string | undefined): PrintMarginIntegrationMode {
  return value === "live" || value === "mock" || value === "off" ? value : "off";
}

export function getPrintMarginClientConfig(
  env: NodeJS.ProcessEnv = process.env
): PrintMarginClientConfig {
  return {
    apiKey: env.PRINTMARGIN_API_KEY?.trim() || undefined,
    baseUrl: normalizeBaseUrl(env.PRINTMARGIN_API_URL),
    mode: parseMode(env.PRINTMARGIN_INTEGRATION_MODE)
  };
}

function getAbortSignal(timeoutMs: number) {
  if (typeof AbortSignal !== "undefined" && "timeout" in AbortSignal) {
    return AbortSignal.timeout(timeoutMs);
  }

  return undefined;
}

function getEntityId(payload: PrintMarginPayload) {
  return payload.id;
}

function buildIdempotencyKey(payload: PrintMarginPayload) {
  return `${payload.sourceSystem}:${payload.entityType}:${payload.id}`;
}

function buildMockExternalId(entityType: PrintMarginEntityType, entityId: string) {
  return `pm-mock-${entityType}-${entityId.slice(0, 8)}`;
}

function getExternalIdFromResponse(response: unknown) {
  if (!response || typeof response !== "object") {
    return null;
  }

  const record = response as Record<string, unknown>;
  const externalId = record.externalId ?? record.id;

  return typeof externalId === "string" && externalId.trim()
    ? externalId.trim()
    : null;
}

async function readJsonResponse(response: Response) {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function formatPrintMarginError(responsePayload: unknown, status: number) {
  if (typeof responsePayload === "string" && responsePayload.trim()) {
    return responsePayload;
  }

  if (responsePayload && typeof responsePayload === "object") {
    try {
      return `PrintMargin request failed with HTTP ${status}: ${JSON.stringify(responsePayload)}`;
    } catch {
      return `PrintMargin request failed with HTTP ${status}.`;
    }
  }

  return `PrintMargin request failed with HTTP ${status}.`;
}

async function sendPrintMarginPayload(
  payload: PrintMarginPayload,
  config = getPrintMarginClientConfig()
): Promise<PrintMarginSendResult> {
  if (config.mode === "off") {
    return {
      crmExternalId: null,
      crmSyncStatus: "NOT_CONFIGURED",
      mode: "off",
      ok: true,
      reason: "PrintMargin integration is disabled."
    };
  }

  const entityType = payload.entityType;
  const entityId = getEntityId(payload);

  if (config.mode === "mock") {
    return {
      crmExternalId: buildMockExternalId(entityType, entityId),
      crmSyncStatus: "SYNCED",
      mode: "mock",
      ok: true,
      response: {
        accepted: true,
        entityId,
        entityType
      }
    };
  }

  if (!config.baseUrl) {
    return {
      crmExternalId: null,
      crmSyncStatus: "NOT_CONFIGURED",
      mode: "live",
      ok: true,
      reason: "PRINTMARGIN_API_URL is not configured."
    };
  }

  try {
    const response = await fetch(`${config.baseUrl}${LIVE_ENDPOINTS[entityType]}`, {
      body: JSON.stringify(payload),
      headers: {
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
        "Content-Type": "application/json",
        "Idempotency-Key": buildIdempotencyKey(payload)
      },
      method: "POST",
      signal: getAbortSignal(config.timeoutMs ?? PRINTMARGIN_REQUEST_TIMEOUT_MS)
    });
    const responsePayload = await readJsonResponse(response);

    if (!response.ok) {
      return {
        crmExternalId: null,
        crmSyncStatus: "FAILED",
        error: formatPrintMarginError(responsePayload, response.status),
        mode: "live",
        ok: false
      };
    }

    return {
      crmExternalId: getExternalIdFromResponse(responsePayload),
      crmSyncStatus: "SYNCED",
      mode: "live",
      ok: true,
      response: responsePayload
    };
  } catch (error) {
    return {
      crmExternalId: null,
      crmSyncStatus: "FAILED",
      error: error instanceof Error ? error.message : "Unknown PrintMargin error.",
      mode: "live",
      ok: false
    };
  }
}

export function sendPrintMarginOrder(
  payload: PrintMarginOrderPayload,
  config?: PrintMarginClientConfig
) {
  return sendPrintMarginPayload(payload, config);
}

export function sendPrintMarginCustomRequest(
  payload: PrintMarginCustomRequestPayload,
  config?: PrintMarginClientConfig
) {
  return sendPrintMarginPayload(payload, config);
}
