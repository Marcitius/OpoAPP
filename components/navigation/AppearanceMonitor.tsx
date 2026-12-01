"use client";
import { useEffect } from "react";
import { watchAppearance } from "./appearance";
export default function AppearanceMonitor() {
  useEffect(watchAppearance, []);
  return null;
}
