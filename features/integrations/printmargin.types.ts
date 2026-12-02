export const PRINTMARGIN_CONTRACT_VERSION = "1.0";
export const PRINTMARGIN_SOURCE_SYSTEM = "schmerzenn-print-shop";

export type PrintMarginIntegrationMode = "live" | "mock" | "off";
export type PrintMarginEntityType = "custom_request" | "order";
export type PrintMarginCurrency = "RUB";

export type PrintMarginCustomerPayload = {
  email: string;
  name: string;
  phone: string;
};

export type PrintMarginMoneyPayload = {
  amount: number;
  currency: PrintMarginCurrency;
};

export type PrintMarginOrderItemPayload = {
  color: string;
  customOptions: Record<string, unknown>;
  lineTotal: PrintMarginMoneyPayload;
  material: string;
  price: PrintMarginMoneyPayload;
  productId: string;
  quantity: number;
  size: string;
  sku: string;
  title: string;
};

export type PrintMarginOrderPayload = {
  contractVersion: typeof PRINTMARGIN_CONTRACT_VERSION;
  createdAt: string;
  customer: PrintMarginCustomerPayload;
  delivery: {
    address: string;
    method: string;
    price: PrintMarginMoneyPayload;
  };
  entityType: "order";
  id: string;
  items: PrintMarginOrderItemPayload[];
  notes: string;
  orderNumber: string;
  payment: {
    method: string;
    status: string;
  };
  sourceSystem: typeof PRINTMARGIN_SOURCE_SYSTEM;
  status: string;
  totals: {
    grandTotal: PrintMarginMoneyPayload;
    subtotal: PrintMarginMoneyPayload;
  };
  updatedAt: string;
};

export type PrintMarginCustomRequestPayload = {
  color: string;
  comment: string;
  contractVersion: typeof PRINTMARGIN_CONTRACT_VERSION;
  createdAt: string;
  customer: PrintMarginCustomerPayload;
  entityType: "custom_request";
  estimatedPrice: PrintMarginMoneyPayload | null;
  file: {
    name: string;
    url: string;
  };
  id: string;
  linkedOrder: string | null;
  material: string;
  quantity: number;
  sourceSystem: typeof PRINTMARGIN_SOURCE_SYSTEM;
  status: string;
  updatedAt: string;
};

export type PrintMarginPayload =
  | PrintMarginCustomRequestPayload
  | PrintMarginOrderPayload;

export type PrintMarginSendResult =
  | {
      crmExternalId: null;
      crmSyncStatus: "NOT_CONFIGURED";
      mode: "live" | "off";
      ok: true;
      reason: string;
    }
  | {
      crmExternalId: string;
      crmSyncStatus: "SYNCED";
      mode: "mock";
      ok: true;
      response: {
        accepted: true;
        entityId: string;
        entityType: PrintMarginEntityType;
      };
    }
  | {
      crmExternalId: string | null;
      crmSyncStatus: "SYNCED";
      mode: "live";
      ok: true;
      response: unknown;
    }
  | {
      crmExternalId: null;
      crmSyncStatus: "FAILED";
      error: string;
      mode: "live";
      ok: false;
    };
