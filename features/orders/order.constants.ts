export const CHECKOUT_DELIVERY_METHODS = [
  {
    description: "Подходит для заказов по городу.",
    label: "Курьерская доставка",
    value: "COURIER"
  },
  {
    description: "Менеджер согласует удобное время выдачи.",
    label: "Самовывоз",
    value: "PICKUP"
  },
  {
    description: "Для отправки в другой город после согласования.",
    label: "Транспортная компания",
    value: "TRANSPORT_COMPANY"
  }
] as const;

export const CHECKOUT_PAYMENT_METHODS = [
  {
    description: "Оплатите заказ при получении после проверки изделия.",
    label: "При получении",
    value: "CASH_ON_DELIVERY"
  },
  {
    description: "После подтверждения заказа менеджер отправит реквизиты.",
    label: "Оплата по счету",
    value: "BANK_TRANSFER"
  },
  {
    description: "Итоговая стоимость согласуется после проверки заказа.",
    label: "Согласование после расчета",
    value: "AGREEMENT_AFTER_REVIEW"
  }
] as const;

export type CheckoutDeliveryMethod =
  (typeof CHECKOUT_DELIVERY_METHODS)[number]["value"];

export type CheckoutPaymentMethod =
  (typeof CHECKOUT_PAYMENT_METHODS)[number]["value"];

export const CHECKOUT_DELIVERY_ESTIMATE = 350;
export const CHECKOUT_FREE_DELIVERY_FROM = 5000;

export function calculateCheckoutDelivery(
  subtotal: number,
  deliveryMethod: CheckoutDeliveryMethod
) {
  if (
    subtotal === 0 ||
    deliveryMethod === "PICKUP" ||
    subtotal >= CHECKOUT_FREE_DELIVERY_FROM
  ) {
    return 0;
  }

  return CHECKOUT_DELIVERY_ESTIMATE;
}
