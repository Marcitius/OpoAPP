"use client";
import { useSyncExternalStore } from "react";
import { chooseAppearance, preference, subscribe } from "./appearance";
const options = [
  ["system", "Según el dispositivo"],
  ["light", "Claro"],
  ["dark", "Oscuro"],
] as const;
export default function AppearancePicker() {
  const value = useSyncExternalStore(subscribe, preference, () => "system" as const);
  return (
    <fieldset className="appearance-picker">
      <legend className="ux-label">Apariencia</legend>
      {options.map(([id, name]) => (
        <label key={id}>
          <input type="radio" name="opogc-appearance" value={id}
            checked={value === id} onChange={() => chooseAppearance(id)} />
          <span>{name}</span>
        </label>
      ))}
    </fieldset>
  );
}
