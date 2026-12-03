"use client";
import { useEffect } from "react";
import { watchAppViewport } from "./keyboardViewport";
// At the layout root so account/login fields get the same behavior as study.
export default function useAppViewport() {
  useEffect(watchAppViewport, []);
}
export function AppViewport() {
  useAppViewport();
  return null;
}
