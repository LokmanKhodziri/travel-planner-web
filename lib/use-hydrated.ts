"use client";

import { useEffect, useState } from "react";

/**
 * False on the server and during the first client render, true afterwards.
 *
 * Forms use this to block their submit button until React is listening. A
 * native submit before hydration would send the fields as a GET query, which
 * must never happen for passwords.
 */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return hydrated;
}
