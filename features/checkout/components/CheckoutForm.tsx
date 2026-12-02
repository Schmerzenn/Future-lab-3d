"use client";

import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { useState } from "react";
import { Button, Card, Input, Select, Textarea } from "@/components/ui";
import { clearCart } from "@/features/cart/cart.store";
import type { CartState } from "@/features/cart/cart.types";
import {
  CHECKOUT_DELIVERY_METHODS,
  CHECKOUT_PAYMENT_METHODS,
  type CheckoutDeliveryMethod,
  type CheckoutPaymentMethod
} from "@/features/orders/order.constants";
import { EMAIL_PATTERN } from "@/lib/validation";

type CheckoutFormProps = {
  cart: CartState;
  deliveryMethod: CheckoutDeliveryMethod;
  onDeliveryMethodChange: (method: CheckoutDeliveryMethod) => void;
};

type CheckoutFormValues = {
  address: string;
  city: string;
  comment: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: CheckoutDeliveryMethod;
  paymentMethod: CheckoutPaymentMethod;
};

type CheckoutFormErrors = Partial<Record<keyof CheckoutFormValues | "items", string>>;

type CreateOrderResponse =
  | {
      order: {
        orderNumber: string;
      };
    }
  | {
      error: {
        message: string;
      };
    };

function formatRussianPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const localDigits = digits.replace(/^([78])/, "").slice(0, 10);

  if (!localDigits) {
    return "";
  }

  const firstPart = localDigits.slice(0, 3);
  const secondPart = localDigits.slice(3, 6);
  const thirdPart = localDigits.slice(6, 8);
  const fourthPart = localDigits.slice(8, 10);
  const parts = [`+7 ${firstPart}`];

  if (secondPart) {
    parts.push(` ${secondPart}`);
  }

  if (thirdPart) {
    parts.push(`-${thirdPart}`);
  }

  if (fourthPart) {
    parts.push(`-${fourthPart}`);
  }

  return parts.join("");
}

function validateCheckoutForm(values: CheckoutFormValues, cart: CartState) {
  const errors: CheckoutFormErrors = {};

  if (cart.items.length === 0) {
    errors.items = "Корзина пуста";
  }

  if (values.customerName.trim().length < 2) {
    errors.customerName = "Укажите имя";
  }

  if (values.customerPhone.trim().length < 7) {
    errors.customerPhone = "Укажите телефон";
  }

  if (!EMAIL_PATTERN.test(values.customerEmail.trim())) {
    errors.customerEmail = "Укажите корректный email";
  }

  if (values.city.trim().length < 2) {
    errors.city = "Укажите город";
  }

  if (values.address.trim().length < 5) {
    errors.address = "Укажите адрес доставки";
  }

  if (values.comment.trim().length > 500) {
    errors.comment = "Комментарий должен быть не длиннее 500 символов";
  }

  return errors;
}

function hasErrors(errors: CheckoutFormErrors) {
  return Object.keys(errors).length > 0;
}

export function CheckoutForm({
  cart,
  deliveryMethod,
  onDeliveryMethodChange
}: CheckoutFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<CheckoutFormValues>({
    address: "",
    city: "",
    comment: "",
    customerEmail: "",
    customerName: "",
    customerPhone: "",
    deliveryMethod,
    paymentMethod: "AGREEMENT_AFTER_REVIEW"
  });
  const [errors, setErrors] = useState<CheckoutFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleInputChange(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value } = event.target;

    const nextValue =
      name === "customerPhone" ? formatRussianPhone(value) : value;

    setValues((currentValues) => ({
      ...currentValues,
      [name]: nextValue
    }));

    if (name === "deliveryMethod") {
      onDeliveryMethodChange(nextValue as CheckoutDeliveryMethod);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validateCheckoutForm(values, cart);
    setErrors(nextErrors);
    setSubmitError(null);

    if (hasErrors(nextErrors)) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        body: JSON.stringify({
          ...values,
          address: values.address.trim(),
          city: values.city.trim(),
          comment: values.comment.trim(),
          customerEmail: values.customerEmail.trim(),
          customerName: values.customerName.trim(),
          customerPhone: values.customerPhone.trim(),
          items: cart.items.map((item) => ({
            options: item.options,
            productId: item.productId,
            quantity: item.quantity
          }))
        }),
        headers: {
          "Content-Type": "application/json"
        },
        method: "POST"
      });
      const payload = (await response.json()) as CreateOrderResponse;

      if (!response.ok || !("order" in payload)) {
        setSubmitError(
          "error" in payload
            ? payload.error.message
            : "Не удалось оформить заказ"
        );
        return;
      }

      clearCart();
      router.push(`/order-success/${payload.order.orderNumber}`);
    } catch {
      setSubmitError("Не удалось отправить заказ. Попробуйте еще раз.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div>
          <h2 className="font-display text-2xl font-black text-foreground">
            Контакты и доставка
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Эти данные нужны только для связи и передачи заказа в работу.
          </p>
        </div>

        {errors.items ? (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
            {errors.items}
          </p>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            autoComplete="name"
            error={errors.customerName}
            label="Имя"
            name="customerName"
            onChange={handleInputChange}
            placeholder="Иван"
            value={values.customerName}
          />
          <Input
            autoComplete="tel"
            error={errors.customerPhone}
            label="Телефон"
            maxLength={16}
            name="customerPhone"
            onChange={handleInputChange}
            placeholder="+7 900 000-00-00"
            type="tel"
            value={values.customerPhone}
          />
          <Input
            autoComplete="email"
            className="sm:col-span-2"
            error={errors.customerEmail}
            label="Email"
            name="customerEmail"
            onChange={handleInputChange}
            placeholder="client@mail.ru"
            type="email"
            value={values.customerEmail}
          />
          <Input
            autoComplete="address-level2"
            error={errors.city}
            label="Город"
            name="city"
            onChange={handleInputChange}
            placeholder="Москва"
            value={values.city}
          />
          <Input
            autoComplete="street-address"
            error={errors.address}
            label="Адрес"
            name="address"
            onChange={handleInputChange}
            placeholder="Улица, дом, квартира"
            value={values.address}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Способ доставки"
            name="deliveryMethod"
            onChange={handleInputChange}
            value={values.deliveryMethod}
          >
            {CHECKOUT_DELIVERY_METHODS.map((method) => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </Select>
          <Select
            label="Способ оплаты"
            name="paymentMethod"
            onChange={handleInputChange}
            value={values.paymentMethod}
          >
            {CHECKOUT_PAYMENT_METHODS.map((method) => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </Select>
        </div>

        <Textarea
          error={errors.comment}
          helperText="Можно указать удобное время связи, детали доставки или пожелания по печати."
          label="Комментарий"
          name="comment"
          onChange={handleInputChange}
          placeholder="Комментарий к заказу"
          value={values.comment}
        />

        {submitError ? (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
            {submitError}
          </p>
        ) : null}

        <Button disabled={isSubmitting} fullWidth size="lg" type="submit">
          {isSubmitting ? "Оформляем..." : "Подтвердить заказ"}
        </Button>
      </form>
    </Card>
  );
}
