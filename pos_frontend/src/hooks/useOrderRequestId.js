import { useCallback, useEffect, useRef } from "react";

const newRequestId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

/**
 * One id per cart. Every submit of the same cart (a double tap, or a retry
 * after a network error) sends the same id, and the server creates the order
 * only once. Any change to the cart starts a new id.
 */
const useOrderRequestId = (cart) => {
  const idRef = useRef(null);

  useEffect(() => {
    idRef.current = null;
  }, [cart]);

  return useCallback(() => {
    if (!idRef.current) idRef.current = newRequestId();
    return idRef.current;
  }, []);
};

export default useOrderRequestId;
