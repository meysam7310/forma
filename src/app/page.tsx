
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";

// =============================================
// PRODUCT DATA
// =============================================

const gallery = [
  {
    src: "/images/aura-front-angle.webp",
    label: "Front three-quarter view",
    alt: "AURA lounge chair viewed from the front at an angle",
  },
  {
    src: "/images/aura-front.webp",
    label: "Front view",
    alt: "AURA lounge chair viewed from the front",
  },
  {
    src: "/images/aura-side.webp",
    label: "Side profile",
    alt: "AURA lounge chair viewed from the side",
  },
  {
    src: "/images/aura-rear-angle.webp",
    label: "Rear three-quarter view",
    alt: "AURA lounge chair viewed from the rear",
  },
];

const fabrics = [
  {
    id: "linen",
    name: "Natural Linen",
    color: "#D7CBB9",
    price: 0,
  },
  {
    id: "boucle",
    name: "Ivory Bouclé",
    color: "#EAE4D9",
    price: 90,
  },
  {
    id: "stone",
    name: "Stone Grey",
    color: "#AAA9A2",
    price: 110,
  },
  {
    id: "moss",
    name: "Moss Wool",
    color: "#77796B",
    price: 130,
  },
];

const woods = [
  {
    id: "oak",
    name: "Natural Oak",
    color: "#B58D62",
    price: 0,
  },
  {
    id: "walnut",
    name: "Dark Walnut",
    color: "#694A35",
    price: 85,
  },
  {
    id: "black",
    name: "Black Ash",
    color: "#302F2C",
    price: 60,
  },
];

const sizes = [
  {
    id: "wide",
    name: "Wide",
    dimensions: "86 × 85 × 76 cm",
    price: 160,
  },
  {
    id: "standard",
    name: "Standard",
    dimensions: "78 × 82 × 76 cm",
    price: 0,
  },
];

// =============================================
// CONSTANTS
// =============================================

const BASE_PRICE = 1290;
const CART_STORAGE_KEY = "forma-cart";

const LENS_SIZE = 174;
const ZOOM_SCALE = 2.6;

const money = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

// =============================================
// TYPES
// =============================================

type ZoomPoint = {
  x: number;
  y: number;
  width: number;
  height: number;
};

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

// =============================================
// CART DATA VALIDATION
// =============================================

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }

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
    item.quantity > 0
  );
}

// =============================================
// MAIN PAGE
// =============================================

export default function HomePage() {
  // ---------------------------------------------
  // Gallery state
  // ---------------------------------------------

  const [activeImage, setActiveImage] = useState(0);
  const [zoomPoint, setZoomPoint] = useState<ZoomPoint | null>(null);

  // ---------------------------------------------
  // Product configuration state
  // ---------------------------------------------

  const [fabricId, setFabricId] = useState("linen");
  const [woodId, setWoodId] = useState("oak");
  const [sizeId, setSizeId] = useState("standard");

  // ---------------------------------------------
  // Cart state
  // ---------------------------------------------

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [feedback, setFeedback] = useState("");

  // =============================================
  // SELECTED PRODUCT OPTIONS
  // =============================================

  const fabric = fabrics.find(
    (item) => item.id === fabricId
  ) ?? fabrics[0];

  const wood = woods.find(
    (item) => item.id === woodId
  ) ?? woods[0];

  const size = sizes.find(
    (item) => item.id === sizeId
  ) ?? sizes[1];

  const currentImage = gallery[activeImage];

  const total =
    BASE_PRICE +
    fabric.price +
    wood.price +
    size.price;

  // =============================================
  // CART TOTALS
  // =============================================

  const cartQuantity = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  // =============================================
  // LOAD CART FROM LOCAL STORAGE
  // =============================================

  useEffect(() => {
    try {
      const savedCart = window.localStorage.getItem(
        CART_STORAGE_KEY
      );

      if (savedCart) {
        const parsed: unknown = JSON.parse(savedCart);

        if (Array.isArray(parsed)) {
          setCart(parsed.filter(isCartItem));
        }
      }
    } catch {
      setCart([]);
    } finally {
      setCartReady(true);
    }
  }, []);

  // =============================================
  // SAVE CART TO LOCAL STORAGE
  // =============================================

  useEffect(() => {
    if (!cartReady) return;

    try {
      window.localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(cart)
      );
    } catch {
      // Cart remains available in memory for this session.
    }
  }, [cart, cartReady]);

  // =============================================
  // CART DRAWER SCROLL CONTROL
  // Prevent page layout shift when drawer opens.
  // =============================================

  useEffect(() => {
    if (!isCartOpen) return;

    const body = document.body;

    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;

    const scrollbarWidth =
      window.innerWidth -
      document.documentElement.clientWidth;

    const currentPaddingRight =
      Number.parseFloat(
        window.getComputedStyle(body).paddingRight
      ) || 0;

    body.style.overflow = "hidden";

    if (scrollbarWidth > 0) {
      body.style.paddingRight =
        `${currentPaddingRight + scrollbarWidth}px`;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsCartOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [isCartOpen]);

  // =============================================
  // IMAGE GALLERY
  // =============================================

  function handleZoomMove(
    event: MouseEvent<HTMLDivElement>
  ) {
    const rect = event.currentTarget.getBoundingClientRect();

    const x = Math.max(
      0,
      Math.min(event.clientX - rect.left, rect.width)
    );

    const y = Math.max(
      0,
      Math.min(event.clientY - rect.top, rect.height)
    );

    setZoomPoint({
      x,
      y,
      width: rect.width,
      height: rect.height,
    });
  }

  function changeImage(index: number) {
    setActiveImage(index);
    setZoomPoint(null);
  }

  // =============================================
  // CIRCULAR MAGNIFIER POSITION
  // =============================================

  const lensX = zoomPoint
    ? Math.min(
        Math.max(
          zoomPoint.x,
          LENS_SIZE / 2
        ),
        zoomPoint.width - LENS_SIZE / 2
      )
    : 0;

  const lensY = zoomPoint
    ? Math.min(
        Math.max(
          zoomPoint.y,
          LENS_SIZE / 2
        ),
        zoomPoint.height - LENS_SIZE / 2
      )
    : 0;

  const zoomImageLeft = zoomPoint
    ? LENS_SIZE / 2 +
      zoomPoint.x -
      lensX -
      zoomPoint.x * ZOOM_SCALE
    : 0;

  const zoomImageTop = zoomPoint
    ? LENS_SIZE / 2 +
      zoomPoint.y -
      lensY -
      zoomPoint.y * ZOOM_SCALE
    : 0;

  // =============================================
  // ADD PRODUCT TO CART
  // =============================================

  function addToBag() {
    const variantId = `${fabricId}-${woodId}-${sizeId}`;

    const newItem: CartItem = {
      id: variantId,
      name: "AURA Lounge Chair",
      image: currentImage.src,
      fabricName: fabric.name,
      woodName: wood.name,
      sizeName: size.name,
      dimensions: size.dimensions,
      unitPrice: total,
      quantity: 1,
    };

    setCart((previousCart) => {
      const existingItem = previousCart.find(
        (item) => item.id === variantId
      );

      if (existingItem) {
        return previousCart.map((item) =>
          item.id === variantId
            ? {
                ...item,
                quantity: item.quantity + 1,
              }
            : item
        );
      }

      return [...previousCart, newItem];
    });

    setFeedback("");
    setIsCartOpen(true);
  }

  // =============================================
  // UPDATE CART QUANTITY
  // =============================================

  function updateQuantity(id: string, change: number) {
    setCart((previousCart) =>
      previousCart.flatMap((item) => {
        if (item.id !== id) {
          return [item];
        }

        const nextQuantity = item.quantity + change;

        if (nextQuantity <= 0) {
          return [];
        }

        return [
          {
            ...item,
            quantity: nextQuantity,
          },
        ];
      })
    );
  }

  // =============================================
  // REMOVE CART ITEM
  // =============================================

  function removeCartItem(id: string) {
    setCart((previousCart) =>
      previousCart.filter((item) => item.id !== id)
    );
  }

  // =============================================
  // CLEAR CART
  // =============================================

  function clearCart() {
    setCart([]);
  }

  // =============================================
  // RENDER
  // =============================================

  return (
    <div className="page-frame">

      {/* =======================================
          MAIN PRODUCT CARD
      ======================================= */}

      <div className="store-shell">

        {/* HEADER */}
        <header className="site-header">
          <div className="header-inner">

            {/* Logo — left side */}
            <Link
              href="/"
              className="brand"
              aria-label="FORMA home"
            >
              FORMA
            </Link>

            {/* Navigation — right side */}
            <nav
              className="header-nav"
              aria-label="Main navigation"
            >
              <button
                type="button"
                className="bag-trigger"
                onClick={() => setIsCartOpen(true)}
                aria-expanded={isCartOpen}
                aria-controls="cart-drawer"
              >
                BAG ({cartQuantity})
              </button>

              <Link href="#about">ABOUT</Link>
              <Link href="#collection">COLLECTION</Link>
            </nav>

          </div>
        </header>

        <main>
          <section
            className="product-layout"
            id="collection"
          >

            {/* =================================
                LEFT — PRODUCT INFORMATION
            ================================= */}

            <div className="product-panel">

              <div className="product-intro">
                <span className="collection-label">
                  SIGNATURE COLLECTION
                </span>

                <h1 className="product-title">
                  AURA
                </h1>

                <p className="product-subtitle">
                  Lounge Chair
                </p>

                <p className="product-description">
                  Considered design. Natural materials.
                  Lasting comfort.
                </p>
              </div>

              {/* PRICE */}

              <div className="price-row">
                <span className="availability">
                  Made to order
                </span>

                <strong className="product-price">
                  {money.format(total)}
                </strong>
              </div>

              {/* UPHOLSTERY */}

              <section className="option-section">
                <div className="option-heading">
                  <h2>Upholstery</h2>
                  <span>{fabric.name}</span>
                </div>

                <div className="fabric-options">
                  {fabrics.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={`fabric-button ${
                        fabricId === item.id
                          ? "is-selected"
                          : ""
                      }`}
                      onClick={() => {
                        setFabricId(item.id);
                        setFeedback("");
                      }}
                      aria-label={`Select ${item.name}`}
                      aria-pressed={fabricId === item.id}
                      title={item.name}
                    >
                      <span
                        className="fabric-swatch"
                        style={{
                          backgroundColor: item.color,
                        }}
                      />
                    </button>
                  ))}
                </div>
              </section>

              {/* WOOD FINISH */}

              <section className="option-section">
                <div className="option-heading">
                  <h2>Wood finish</h2>
                  <span>{wood.name}</span>
                </div>

                <div className="wood-options">
                  {woods.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={`wood-button ${
                        woodId === item.id
                          ? "is-selected"
                          : ""
                      }`}
                      onClick={() => {
                        setWoodId(item.id);
                        setFeedback("");
                      }}
                      aria-label={`Select ${item.name}`}
                      aria-pressed={woodId === item.id}
                      title={item.name}
                    >
                      <span
                        className="wood-swatch"
                        style={{
                          backgroundColor: item.color,
                        }}
                      />
                    </button>
                  ))}
                </div>
              </section>

              {/* SIZE */}

              <section className="option-section">
                <div className="option-heading">
                  <h2>Size</h2>
                  <span>{size.name}</span>
                </div>

                <div className="size-options">
                  {sizes.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={`size-button ${
                        sizeId === item.id
                          ? "is-selected"
                          : ""
                      }`}
                      onClick={() => {
                        setSizeId(item.id);
                        setFeedback("");
                      }}
                      aria-pressed={sizeId === item.id}
                    >
                      <span>{item.name}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* ADD TO BAG */}

              <button
                type="button"
                className="add-button"
                onClick={addToBag}
              >
                <span>ADD TO BAG</span>
                <span>{money.format(total)}</span>
              </button>

              {feedback && (
                <p
                  className="cart-feedback"
                  role="status"
                >
                  {feedback}
                </p>
              )}

            </div>

            {/* =================================
                RIGHT — PRODUCT GALLERY
            ================================= */}

            <div className="product-gallery">

              <div
                className="main-image-frame"
                onMouseMove={handleZoomMove}
                onMouseLeave={() => setZoomPoint(null)}
              >
                <Image
                  key={currentImage.src}
                  src={currentImage.src}
                  alt={currentImage.alt}
                  fill
                  priority={activeImage === 0}
                  sizes="(max-width: 760px) 100vw, 50vw"
                  className="main-product-image"
                />

                {/* CIRCULAR MAGNIFIER */}

                {zoomPoint && (
                  <div
                    className="zoom-lens"
                    style={{
                      left: `${lensX}px`,
                      top: `${lensY}px`,
                    }}
                    aria-hidden="true"
                  >
                    <Image
                      src={currentImage.src}
                      alt=""
                      width={Math.ceil(
                        zoomPoint.width * ZOOM_SCALE
                      )}
                      height={Math.ceil(
                        zoomPoint.height * ZOOM_SCALE
                      )}
                      className="zoom-lens-image"
                      style={{
                        left: `${zoomImageLeft}px`,
                        top: `${zoomImageTop}px`,
                        width: `${zoomPoint.width * ZOOM_SCALE}px`,
                        height: `${zoomPoint.height * ZOOM_SCALE}px`,
                        padding: `${18 * ZOOM_SCALE}px`,
                      }}
                    />
                  </div>
                )}

                <span className="image-counter">
                  {String(activeImage + 1).padStart(2, "0")} / 04
                </span>

              </div>

              {/* THUMBNAILS */}

              <div className="gallery-bottom">
                <div className="gallery-thumbnails">
                  {gallery.map((item, index) => (
                    <button
                      key={item.src}
                      type="button"
                      className={`thumbnail-button ${
                        activeImage === index
                          ? "is-active"
                          : ""
                      }`}
                      onClick={() => changeImage(index)}
                      aria-label={`View ${item.label}`}
                      aria-pressed={activeImage === index}
                    >
                      <span className="thumbnail-image">
                        <Image
                          src={item.src}
                          alt=""
                          fill
                          sizes="100px"
                          className="thumbnail-photo"
                        />
                      </span>
                    </button>
                  ))}
                </div>

                <p
                  className="gallery-caption"
                  aria-live="polite"
                >
                  {currentImage.label}
                </p>
              </div>

            </div>

          </section>
        </main>
      </div>

      {/* =======================================
          PRODUCT HIGHLIGHTS
      ======================================= */}

      <section
        className="product-details-band"
        id="about"
      >
        <div className="product-details-inner">

          <article className="detail-item">
            <span className="detail-number">
              01 / MATERIALS
            </span>

            <h2>Natural materials</h2>

            <p>
              Selected upholstery and oak finishes.
            </p>
          </article>

          <article className="detail-item">
            <span className="detail-number">
              02 / DESIGN
            </span>

            <h2>Considered proportions</h2>

            <p>
              Designed for everyday comfort.
            </p>
          </article>

          <article className="detail-item">
            <span className="detail-number">
              03 / CRAFT
            </span>

            <h2>Made to order</h2>

            <p>
              Personalized to your selection.
            </p>
          </article>

        </div>
      </section>

      {/* =======================================
          FOOTER
      ======================================= */}

      <footer className="site-footer">
        <span className="footer-brand">
          FORMA
        </span>

        <span>
          Contemporary furniture. Thoughtfully designed.
        </span>

        <span>
          © 2026 FORMA
        </span>
      </footer>

      {/* =======================================
          SHOPPING CART DRAWER
      ======================================= */}

      {isCartOpen && (
        <div className="cart-overlay">

          {/* BACKDROP */}

          <button
            type="button"
            className="cart-backdrop"
            aria-label="Close shopping bag"
            onClick={() => setIsCartOpen(false)}
          />

          {/* DRAWER */}

          <aside
            className="cart-drawer"
            id="cart-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
          >

            {/* DRAWER HEADER */}

            <div className="cart-drawer-header">
              <div>
                <span className="cart-eyebrow">
                  FORMA / YOUR SELECTION
                </span>

                <h2 id="cart-title">
                  Shopping bag
                  <span> ({cartQuantity})</span>
                </h2>
              </div>

              <button
                type="button"
                className="cart-close"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close shopping bag"
              >
                <X size={19} strokeWidth={1.6} />
              </button>
            </div>

            {/* DRAWER BODY */}

            <div className="cart-drawer-body">

              {cart.length === 0 ? (
                <div className="cart-empty">
                  <ShoppingBag
                    size={34}
                    strokeWidth={1.2}
                  />

                  <h3>Your bag is empty</h3>

                  <p>
                    Discover considered pieces for your
                    living space.
                  </p>

                  <button
                    type="button"
                    className="cart-continue"
                    onClick={() => setIsCartOpen(false)}
                  >
                    CONTINUE SHOPPING
                  </button>
                </div>
              ) : (
                <>
                  <div className="cart-list-heading">
                    <span>YOUR ITEMS</span>

                    <button
                      type="button"
                      onClick={clearCart}
                      className="cart-clear"
                    >
                      CLEAR BAG
                    </button>
                  </div>

                  {cart.map((item) => (
                    <article
                      className="cart-item"
                      key={item.id}
                    >
                      {/* PRODUCT IMAGE */}

                      <div className="cart-item-image">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="110px"
                          className="cart-product-photo"
                        />
                      </div>

                      {/* PRODUCT INFORMATION */}

                      <div className="cart-item-content">
                        <div className="cart-item-title-row">
                          <div>
                            <h3>{item.name}</h3>

                            <p>{item.fabricName}</p>
                            <p>{item.woodName}</p>

                            <p>
                              {item.sizeName} · {item.dimensions}
                            </p>
                          </div>

                          <strong>
                            {money.format(
                              item.unitPrice * item.quantity
                            )}
                          </strong>
                        </div>

                        {/* QUANTITY AND REMOVE */}

                        <div className="cart-item-actions">
                          <div className="cart-quantity">
                            <button
                              type="button"
                              aria-label={`Decrease ${item.name} quantity`}
                              onClick={() =>
                                updateQuantity(item.id, -1)
                              }
                            >
                              <Minus size={13} />
                            </button>

                            <span>{item.quantity}</span>

                            <button
                              type="button"
                              aria-label={`Increase ${item.name} quantity`}
                              onClick={() =>
                                updateQuantity(item.id, 1)
                              }
                            >
                              <Plus size={13} />
                            </button>
                          </div>

                          <button
                            type="button"
                            className="cart-remove"
                            onClick={() =>
                              removeCartItem(item.id)
                            }
                          >
                            <Trash2 size={13} />
                            Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </>
              )}

            </div>

            {/* ===================================
                CART DRAWER FOOTER
            =================================== */}

            {cart.length > 0 && (
              <div className="cart-drawer-footer">

                {/* SUBTOTAL */}

                <div className="cart-subtotal">
                  <span>Subtotal</span>

                  <strong>
                    {money.format(cartTotal)}
                  </strong>
                </div>

                <p>
                  Shipping and any applicable taxes are calculated
                  separately.
                </p>

                {/* PROCEED TO CHECKOUT */}

                <Link
                  href="/checkout"
                  className="cart-continue cart-continue-filled"
                >
                  <span>PROCEED TO CHECKOUT</span>

                  <span>
                    {money.format(cartTotal)} →
                  </span>
                </Link>

                {/* CONTINUE SHOPPING */}

                <button
                  type="button"
                  className="cart-continue"
                  onClick={() => setIsCartOpen(false)}
                >
                  CONTINUE SHOPPING
                </button>

              </div>
            )}

          </aside>
        </div>
      )}

    </div>
  );
}
