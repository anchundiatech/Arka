"use client";

import { useContext } from "react";
import {
  ArkaAuthContext,
  type ArkaAuthContextValue,
} from "@/providers/ArkaAuthContext";

/**
 * Hook de acceso al estado de autenticación por correo electrónico con Pollar.
 */
export function useArkaAuth(): ArkaAuthContextValue {
  return useContext(ArkaAuthContext);
}
