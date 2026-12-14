"use client";

import { useCallback, useState } from "react";

export function useToast() {
  const [message, setMessage] = useState("");
  const showToast = useCallback((text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(""), 3200);
  }, []);
  return { message, showToast };
}
