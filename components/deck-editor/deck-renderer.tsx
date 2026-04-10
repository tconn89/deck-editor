"use client";

import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import type { Geometry, GeometryCategory } from "@/lib/deck-editor/types";

interface DeckRendererProps {
  geometry: Geometry[];
  width?: number;
  height?: number;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
}

// Color palette for different geometry categories
const CATEGORY_COLORS: Record<GeometryCategory, { fill: string; stroke: string }> = {
  house: { fill: "#64748b", stroke: "#475569" },
  "deck-surface": { fill: "#d4a574", stroke: "#a67c52" },
  ledger: { fill: "none", stroke: "#7c3aed" },
  band: { fill: "none", stroke: "#0891b2" },
  beam: { fill: "none", stroke: "#dc2626" },
  joist: { fill: "none", stroke: "#9ca3af" },
  post: { fill: "#1e293b", stroke: "#0f172a" },
  "railing-post": { fill: "#0f766e", stroke: "#134e4a" },
  "railing-section": { fill: "none", stroke: "#0f766e" },
  "stair-surface": { fill: "#c9a56b", stroke: "#a67c52" },
  stringer: { fill: "none", stroke: "#854d0e" },
};

export function DeckRenderer({
  geometry,
  width = 800,
  height = 600,
  selectedId,
  onSelect,
}: DeckRendererProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity);

  useEffect(() => {
    if (!svgRef.current || geometry.length === 0) return;

    const svg = d3.select(svgRef.current);

    // Clear previous content
    svg.selectAll("*").remove();

    // Calculate bounds from geometry
    const bounds = calculateBounds(geometry);
    const padding = 40;

    // Calculate scale to fit
    const scaleX = (width - padding * 2) / (bounds.maxX - bounds.minX);
    const scaleY = (height - padding * 2) / (bounds.maxY - bounds.minY);
    const scale = Math.min(scaleX, scaleY, 2); // Cap scale at 2x

    // Center offset
    const centerX = width / 2 - ((bounds.maxX + bounds.minX) / 2) * scale;
    const centerY = height / 2 - ((bounds.maxY + bounds.minY) / 2) * scale;

    // Create main group for content
    const g = svg.append("g").attr("class", "deck-content");

    // Apply initial transform
    const initialTransform = d3.zoomIdentity.translate(centerX, centerY).scale(scale);

    // Setup zoom behavior
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 10])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
        setTransform(event.transform);
      });

    svg.call(zoom);
    svg.call(zoom.transform, initialTransform);

    // Add grid pattern
    const defs = svg.append("defs");
    const gridSize = 12; // 12 inches = 1 foot

    defs
      .append("pattern")
      .attr("id", "grid")
      .attr("width", gridSize)
      .attr("height", gridSize)
      .attr("patternUnits", "userSpaceOnUse")
      .append("path")
      .attr("d", `M ${gridSize} 0 L 0 0 0 ${gridSize}`)
      .attr("fill", "none")
      .attr("stroke", "#e5e7eb")
      .attr("stroke-width", 0.5);

    // Add grid background
    g.append("rect")
      .attr("x", bounds.minX - 100)
      .attr("y", bounds.minY - 100)
      .attr("width", bounds.maxX - bounds.minX + 200)
      .attr("height", bounds.maxY - bounds.minY + 200)
      .attr("fill", "url(#grid)");

    // Sort geometry by render order
    const sortedGeometry = [...geometry].sort((a, b) => {
      const order: GeometryCategory[] = [
        "house",
        "deck-surface",
        "stair-surface",
        "joist",
        "band",
        "ledger",
        "beam",
        "stringer",
        "railing-section",
        "post",
        "railing-post",
      ];
      return order.indexOf(a.category) - order.indexOf(b.category);
    });

    // Render each geometry element
    sortedGeometry.forEach((geo) => {
      const colors = CATEGORY_COLORS[geo.category];
      const isSelected = selectedId === geo.id;

      switch (geo.type) {
        case "rect":
          g.append("rect")
            .attr("x", geo.x)
            .attr("y", geo.y)
            .attr("width", geo.width)
            .attr("height", geo.height)
            .attr("fill", colors.fill)
            .attr("stroke", isSelected ? "#2563eb" : colors.stroke)
            .attr("stroke-width", isSelected ? 3 : 1)
            .attr("cursor", "pointer")
            .attr("class", `geo-${geo.category}`)
            .on("click", (event) => {
              event.stopPropagation();
              onSelect?.(geo.id);
            })
            .append("title")
            .text(geo.label || geo.id);
          break;

        case "line":
          g.append("line")
            .attr("x1", geo.x1)
            .attr("y1", geo.y1)
            .attr("x2", geo.x2)
            .attr("y2", geo.y2)
            .attr("stroke", isSelected ? "#2563eb" : colors.stroke)
            .attr("stroke-width", geo.strokeWidth || 2)
            .attr("stroke-linecap", "round")
            .attr("cursor", "pointer")
            .attr("class", `geo-${geo.category}`)
            .on("click", (event) => {
              event.stopPropagation();
              onSelect?.(geo.id);
            })
            .append("title")
            .text(geo.label || geo.id);
          break;

        case "circle":
          g.append("circle")
            .attr("cx", geo.cx)
            .attr("cy", geo.cy)
            .attr("r", geo.r)
            .attr("fill", colors.fill)
            .attr("stroke", isSelected ? "#2563eb" : colors.stroke)
            .attr("stroke-width", isSelected ? 2 : 1)
            .attr("cursor", "pointer")
            .attr("class", `geo-${geo.category}`)
            .on("click", (event) => {
              event.stopPropagation();
              onSelect?.(geo.id);
            })
            .append("title")
            .text(geo.label || geo.id);
          break;

        case "path":
          g.append("path")
            .attr("d", geo.d)
            .attr("fill", colors.fill)
            .attr("stroke", isSelected ? "#2563eb" : colors.stroke)
            .attr("stroke-width", isSelected ? 2 : 1)
            .attr("cursor", "pointer")
            .attr("class", `geo-${geo.category}`)
            .on("click", (event) => {
              event.stopPropagation();
              onSelect?.(geo.id);
            })
            .append("title")
            .text(geo.label || geo.id);
          break;
      }
    });

    // Add dimension labels
    const deckSurface = geometry.find((g) => g.id === "deck_surface");
    if (deckSurface && deckSurface.type === "rect") {
      // Width dimension
      g.append("text")
        .attr("x", deckSurface.x + deckSurface.width / 2)
        .attr("y", deckSurface.y + deckSurface.height + 20)
        .attr("text-anchor", "middle")
        .attr("font-size", "10px")
        .attr("fill", "#64748b")
        .text(`${Math.round(deckSurface.width / 12)}'`);

      // Depth dimension
      g.append("text")
        .attr("x", deckSurface.x - 15)
        .attr("y", deckSurface.y + deckSurface.height / 2)
        .attr("text-anchor", "middle")
        .attr("font-size", "10px")
        .attr("fill", "#64748b")
        .attr("transform", `rotate(-90, ${deckSurface.x - 15}, ${deckSurface.y + deckSurface.height / 2})`)
        .text(`${Math.round(deckSurface.height / 12)}'`);
    }

    // Click on background to deselect
    svg.on("click", () => {
      onSelect?.(null);
    });
  }, [geometry, width, height, selectedId, onSelect]);

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-white rounded-lg border border-border">
      <svg
        ref={svgRef}
        width={width}
        height={height}
        className="w-full h-full"
        style={{ touchAction: "none" }}
      />
      <div className="absolute bottom-3 right-3 flex items-center gap-2 text-xs text-muted-foreground bg-white/90 px-2 py-1 rounded">
        <span>Zoom: {Math.round(transform.k * 100)}%</span>
      </div>
    </div>
  );
}

function calculateBounds(geometry: Geometry[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  geometry.forEach((geo) => {
    switch (geo.type) {
      case "rect":
        minX = Math.min(minX, geo.x);
        maxX = Math.max(maxX, geo.x + geo.width);
        minY = Math.min(minY, geo.y);
        maxY = Math.max(maxY, geo.y + geo.height);
        break;
      case "line":
        minX = Math.min(minX, geo.x1, geo.x2);
        maxX = Math.max(maxX, geo.x1, geo.x2);
        minY = Math.min(minY, geo.y1, geo.y2);
        maxY = Math.max(maxY, geo.y1, geo.y2);
        break;
      case "circle":
        minX = Math.min(minX, geo.cx - geo.r);
        maxX = Math.max(maxX, geo.cx + geo.r);
        minY = Math.min(minY, geo.cy - geo.r);
        maxY = Math.max(maxY, geo.cy + geo.r);
        break;
    }
  });

  return { minX, maxX, minY, maxY };
}
