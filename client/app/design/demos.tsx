"use client";

import { useState } from "react";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { OptionPicker, type OptionValue } from "@/components/ui/option-picker";

const COLORS: OptionValue[] = [
  { id: "terracotta", label: "Terracotta", swatch: "#B8613A" },
  { id: "sage", label: "Sage", swatch: "#7E8F79" },
  { id: "cream", label: "Cream", swatch: "#EDE3CF" },
  { id: "indigo", label: "Indigo", swatch: "#2F3B63", unavailable: true },
  { id: "charcoal", label: "Charcoal", swatch: "#2B2B2B" },
];

const SIZES: OptionValue[] = [
  { id: "s", label: "Small" },
  { id: "m", label: "Medium" },
  { id: "l", label: "Large" },
  { id: "xl", label: "XL", unavailable: true },
];

export function OptionDemos() {
  const [color, setColor] = useState("terracotta");
  const [size, setSize] = useState("m");
  return (
    <div className="grid gap-8">
      <OptionPicker name="Glaze" values={COLORS} value={color} onChange={setColor} />
      <OptionPicker name="Size" values={SIZES} value={size} onChange={setSize} />
    </div>
  );
}

export function StepperDemos() {
  const [a, setA] = useState(1);
  const [b, setB] = useState(2);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <QuantityStepper value={a} onChange={setA} max={5} />
      <QuantityStepper value={b} onChange={setB} size="sm" />
    </div>
  );
}
