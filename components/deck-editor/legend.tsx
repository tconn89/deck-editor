"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const LEGEND_ITEMS = [
  { label: "House", color: "#64748b", type: "fill" },
  { label: "Deck Surface", color: "#d4a574", type: "fill" },
  { label: "Ledger", color: "#7c3aed", type: "stroke" },
  { label: "Band (Rim Joist)", color: "#0891b2", type: "stroke" },
  { label: "Beam", color: "#dc2626", type: "stroke" },
  { label: "Joists", color: "#9ca3af", type: "stroke" },
  { label: "Posts", color: "#1e293b", type: "fill" },
  { label: "Railing Posts", color: "#0f766e", type: "fill" },
  { label: "Stairs", color: "#c9a56b", type: "fill" },
];

export function Legend() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Legend</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
          {LEGEND_ITEMS.map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <div
                className="w-4 h-3 rounded-sm flex-shrink-0"
                style={{
                  backgroundColor: item.type === "fill" ? item.color : "transparent",
                  border: item.type === "stroke" ? `2px solid ${item.color}` : "none",
                }}
              />
              <span className="text-xs text-muted-foreground truncate">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
