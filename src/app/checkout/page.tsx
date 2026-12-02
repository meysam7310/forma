"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

type CartItem = {
  id: string;
  name: string;
  image: string;
  fabricName: string;
  woodName: string;
  sizeName: string;
  dimensions: string;
  unitPrice: number;
  quantity: number;
};

const CART_STORAGE_KEY = "forma-cart";

const money = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.image === "string" &&
    typeof item.fabricName === "string" &&
    typeof item.woodName === "string" &&
    typeof item.sizeName === "string" &&
    typeof item.dimensions === "string" &&
    typeof item.unitPrice === "number" &&
    Number.isFinite(item.unitPrice) &&
    item.unitPrice >= 0 &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1
  );
}

export default function CheckoutPage() {
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [error, setError] = useState("");
  const [wasCanceled, setWasCanceled] = useState(false);

  useEffect(() => {
    setWasCanceled(
      new URLSearchParams(window.location.search).get("canceled") === "1"
    );

    try {
      const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
      const parsed: unknown = savedCart ? JSON.parse(savedCart) : [];

      setItems(Array.isArray(parsed) ? parsed.filter(isCartItem) : []);
    } catch {
      setItems([]);
    }
  }, []);

  const subtotal =
    items?.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    ) ?? 0;

  const totalQuantity =
    items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  async function handleCheckout() {
    if (!items || items.length === 0 || isRedirecting) return;

    setError("");
    setIsRedirecting(true);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        // Only send variant IDs and quantities. The server recalculates prices.
        body: JSON.stringify({
          items: items.map((item) => ({
            id: item.id,
            quantity: item.quantity,
          })),
        }),
      });

      const result = (await response.json().catch(() => null)) as
        | { url?: unknown; error?: unknown }
        | null;

      if (!response.ok || typeof result?.url !== "string") {
        const message =
          typeof result?.error === "string"
            ? result.error
            : "We couldn't start secure checkout. Please try again.";

        throw new Error(message);
      }

      window.location.assign(result.url);
    } catch (checkoutError) {
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "Something went wrong. Please try again."
      );
      setIsRedirecting(false);
    }
  }

  if (items === null) {
    return (
      <main className="checkout-page">
        <div className="checkout-loading">Loading your order...</div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="checkout-page">
        <header className="checkout-header">
          <Link href="/" className="checkout-brand">
            FORMA
          </Link>
          <span className="checkout-demo-label">SECURE CHECKOUT</span>
        </header>

        <section className="checkout-empty">
          <h1>Your bag is empty.</h1>
          <p>
            Add a piece from the collection before proceeding to checkout.
          </p>
          <Link href="/" className="checkout-primary-button">
            RETURN TO COLLECTION
            <ArrowRight size={17} />
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <header className="checkout-header">
        <Link href="/" className="checkout-brand">
          FORMA
        </Link>

        <div className="checkout-header-right">
          <span className="checkout-demo-label">SECURE CHECKOUT</span>
          <span className="checkout-secure">
            <LockKeyhole size={14} />
            Powered by Stripe
          </span>
        </div>
      </header>

      <nav className="checkout-breadcrumb" aria-label="Checkout progress">
        <Link href="/">Collection</Link>
        <span>/</span>
        <span>Shopping bag</span>
        <span>/</span>
        <strong>Payment</strong>
      </nav>

      <div className="checkout-layout">
        <section className="payment-panel">
          <div className="payment-heading">
            <span className="checkout-kicker">PAYMENT</span>
            <h1>Complete your order.</h1>
            <p>
              Continue to Stripe’s secure checkout to enter your payment and
              delivery details.
            </p>
          </div>

          {wasCanceled && (
            <div className="checkout-alert checkout-alert-warning" role="status">
              Your payment wasn’t completed. Your items are still in your bag.
            </div>
          )}

          {error && (
            <div className="checkout-alert checkout-alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="gateway-card">
            <div className="gateway-card-top">
              <div className="gateway-icon">
                <LockKeyhole size={18} />
              </div>

              <div>
                <span className="gateway-overline">FORMA / PAYMENT SYSTEM</span>
                <h2>Secure payment by Stripe</h2>
              </div>

              <span className="gateway-badge">SECURE</span>
            </div>

            <div className="gateway-description">
              <ShieldCheck size={19} />
              <p>
                Your payment details are entered directly on Stripe’s secure
                payment page. FORMA does not store your card details.
              </p>
            </div>

            <div className="gateway-amount">
              <span>AMOUNT DUE</span>
              <strong>{money.format(subtotal)}</strong>
              <small>EUR · Euro</small>
            </div>

            <div className="gateway-method">
              <div className="method-mark">
                <LockKeyhole size={16} />
              </div>

              <div>
                <strong>Secure online payment</strong>
                <span>Available payment methods are shown by Stripe</span>
              </div>

              <span className="method-selected">STRIPE</span>
            </div>

            <button
              type="button"
              className="checkout-pay-button"
              onClick={handleCheckout}
              disabled={isRedirecting}
            >
              <span>
                {isRedirecting
                  ? "CONNECTING TO STRIPE..."
                  : "CONTINUE TO SECURE PAYMENT"}
              </span>
              <span>
                {isRedirecting ? "..." : money.format(subtotal)}
              </span>
            </button>

            <div className="gateway-footnote">
              <LockKeyhole size={13} />
              <span>Encrypted checkout · Powered by Stripe</span>
            </div>
          </div>

          <Link href="/" className="back-to-store">
            <ArrowLeft size={16} />
            Return to store
          </Link>
        </section>

        <aside className="order-summary">
          <div className="summary-header">
            <h2>Order summary</h2>
            <span>{totalQuantity} items</span>
          </div>

          <div className="summary-products">
            {items.map((item) => (
              <article className="summary-item" key={item.id}>
                <div className="summary-image">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="100px"
                    className="summary-product-photo"
                  />
                  <span className="summary-quantity">{item.quantity}</span>
                </div>

                <div className="summary-item-info">
                  <h3>{item.name}</h3>
                  <p>{item.fabricName}</p>
                  <p>{item.woodName}</p>
                  <p>
                    {item.sizeName} · {item.dimensions}
                  </p>
                </div>

                <strong className="summary-item-price">
                  {money.format(item.unitPrice * item.quantity)}
                </strong>
              </article>
            ))}
          </div>

          <div className="summary-calculation">
            <div>
              <span>Subtotal</span>
              <strong>{money.format(subtotal)}</strong>
            </div>

            <div>
              <span>Shipping</span>
              <span>Confirmed separately</span>
            </div>

            <div className="summary-total">
              <span>Product total</span>
              <strong>{money.format(subtotal)}</strong>
            </div>
          </div>

          <div className="summary-note">
            <ShieldCheck size={16} />
            <p>
              Your selected configuration and quantities are carried through
              to Stripe. Delivery details are collected during checkout.
            </p>
          </div>
        </aside>
      </div>

      <footer className="checkout-footer">
        <span>FORMA</span>
        <span>SECURE CHECKOUT · POWERED BY STRIPE</span>
      </footer>
    </main>
  );
}
