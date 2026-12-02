import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

const BASE_PRICE_EUR = 1290;
const CURRENCY = "eur";
const MAX_LINE_ITEMS = 20;
const MAX_QUANTITY = 10;

const FABRICS = {
  linen: { name: "Natural Linen", surcharge: 0 },
  boucle: { name: "Ivory Bouclé", surcharge: 90 },
  stone: { name: "Stone Grey", surcharge: 110 },
  moss: { name: "Moss Wool", surcharge: 130 },
} as const;

const WOODS = {
  oak: { name: "Natural Oak", surcharge: 0 },
  walnut: { name: "Dark Walnut", surcharge: 85 },
  black: { name: "Black Ash", surcharge: 60 },
} as const;

const SIZES = {
  wide: {
    name: "Wide",
    dimensions: "86 × 85 × 76 cm",
    surcharge: 160,
  },
  standard: {
    name: "Standard",
    dimensions: "78 × 82 × 76 cm",
    surcharge: 0,
  },
} as const;

type RequestedItem = {
  id: string;
  quantity: number;
};

function isRequestedItem(value: unknown): value is RequestedItem {
  if (typeof value !== "object" || value === null) return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1 &&
    item.quantity <= MAX_QUANTITY
  );
}

function getSiteUrl(request: Request): string {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (process.env.NODE_ENV === "production" && !configuredUrl) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be configured in production.");
  }

  const siteUrl = new URL(configuredUrl || new URL(request.url).origin);

  if (
    process.env.NODE_ENV === "production" &&
    siteUrl.protocol !== "https:"
  ) {
    throw new Error("The production site URL must use HTTPS.");
  }

  return siteUrl.origin;
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !Array.isArray((body as { items?: unknown }).items)
    ) {
      return NextResponse.json(
        { error: "Your shopping bag is invalid. Please refresh and try again." },
        { status: 400 }
      );
    }

    const requestedItems = (body as { items: unknown[] }).items;

    if (
      requestedItems.length === 0 ||
      requestedItems.length > MAX_LINE_ITEMS ||
      !requestedItems.every(isRequestedItem)
    ) {
      return NextResponse.json(
        { error: "Your shopping bag is invalid. Please review your items." },
        { status: 400 }
      );
    }

    // Rebuild each price on the server. Never trust unitPrice or product
    // descriptions sent by the browser/localStorage.
    const lineItems = requestedItems.map((item) => {
      const [fabricId, woodId, sizeId, ...extraParts] = item.id.split("-");

      if (extraParts.length > 0 || !fabricId || !woodId || !sizeId) {
        throw new Error("An item in the shopping bag has an invalid option.");
      }

      const fabric = FABRICS[fabricId as keyof typeof FABRICS];
      const wood = WOODS[woodId as keyof typeof WOODS];
      const size = SIZES[sizeId as keyof typeof SIZES];

      if (!fabric || !wood || !size) {
        throw new Error("An item in the shopping bag has an invalid option.");
      }

      const unitPriceEur =
        BASE_PRICE_EUR +
        fabric.surcharge +
        wood.surcharge +
        size.surcharge;

      return {
        quantity: item.quantity,
        price_data: {
          currency: CURRENCY,
          // EUR uses two decimal minor units: €1,290 becomes 129000.
          unit_amount: unitPriceEur * 100,
          product_data: {
            name: "AURA Lounge Chair",
            description: [
              `Upholstery: ${fabric.name}`,
              `Wood finish: ${wood.name}`,
              `Size: ${size.name} (${size.dimensions})`,
            ].join(" | "),
          },
        },
      };
    });

    const siteUrl = getSiteUrl(request);

    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      success_url: `${siteUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/checkout?canceled=1`,
      billing_address_collection: "required",
      shipping_address_collection: {
        allowed_countries: ["US"],
      },
      phone_number_collection: {
        enabled: true,
      },
      customer_creation: "always",
      locale: "en",
      submit_type: "pay",
      metadata: {
        store: "FORMA",
        product: "AURA Lounge Chair",
      },
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Stripe did not return a checkout URL. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("FORMA checkout session error:", error);

    const hasInvalidOption =
      error instanceof Error && error.message.includes("invalid option");

    const message = hasInvalidOption
      ? error.message
      : "We couldn't start secure checkout. Please try again.";

    return NextResponse.json(
      { error: message },
      { status: hasInvalidOption ? 400 : 500 }
    );
  }
}
