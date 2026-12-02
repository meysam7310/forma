"use client";

import { useEffect } from "react";

export default function ClearCartAfterPayment() {
  useEffect(() => {
    // Rendered only after the server has verified payment_status === "paid".
    window.localStorage.removeItem("forma-cart");
  }, []);

  return null;
}
