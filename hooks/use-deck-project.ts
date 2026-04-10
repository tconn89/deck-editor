"use client";

import { useState, useCallback, useEffect } from "react";
import type { DeckIntent, DeckProject, DeckLayout, Geometry } from "@/lib/deck-editor/types";
import { DEFAULT_INTENT } from "@/lib/deck-editor/types";
import { resolveLayout } from "@/lib/deck-editor/layout-resolver";
import { generateGeometry } from "@/lib/deck-editor/geometry-generator";

const STORAGE_KEY = "deck_editor_project_v1";

function createNewProject(intent: DeckIntent = DEFAULT_INTENT): DeckProject {
  const layout = resolveLayout(intent);
  const geometry = generateGeometry(intent, layout);
  
  return {
    id: `project_${Date.now()}`,
    name: "New Deck Project",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    intent,
    layout,
    geometry,
  };
}

export function useDeckProject() {
  const [project, setProject] = useState<DeckProject | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load from local storage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as DeckProject;
        // Regenerate layout and geometry from stored intent
        const layout = resolveLayout(parsed.intent);
        const geometry = generateGeometry(parsed.intent, layout);
        setProject({
          ...parsed,
          layout,
          geometry,
        });
      } else {
        setProject(createNewProject());
      }
    } catch {
      setProject(createNewProject());
    }
    setIsLoading(false);
  }, []);

  // Save to local storage when project changes
  useEffect(() => {
    if (project && !isLoading) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    }
  }, [project, isLoading]);

  const updateIntent = useCallback((newIntent: DeckIntent) => {
    setProject((prev) => {
      if (!prev) return null;

      const layout = resolveLayout(newIntent);
      const geometry = generateGeometry(newIntent, layout);

      return {
        ...prev,
        intent: newIntent,
        layout,
        geometry,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const patchIntent = useCallback((patch: Partial<DeckIntent>) => {
    setProject((prev) => {
      if (!prev) return null;

      const newIntent = deepMerge(prev.intent, patch);
      const layout = resolveLayout(newIntent);
      const geometry = generateGeometry(newIntent, layout);

      return {
        ...prev,
        intent: newIntent,
        layout,
        geometry,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const resetProject = useCallback(() => {
    const newProject = createNewProject();
    setProject(newProject);
  }, []);

  const setProjectName = useCallback((name: string) => {
    setProject((prev) => {
      if (!prev) return null;
      return { ...prev, name, updatedAt: new Date().toISOString() };
    });
  }, []);

  return {
    project,
    isLoading,
    updateIntent,
    patchIntent,
    resetProject,
    setProjectName,
  };
}

// Deep merge utility for patching intent
function deepMerge<T extends Record<string, unknown>>(target: T, source: Partial<T>): T {
  const result = { ...target };

  for (const key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const sourceValue = source[key];
      const targetValue = target[key];

      if (
        sourceValue &&
        typeof sourceValue === "object" &&
        !Array.isArray(sourceValue) &&
        targetValue &&
        typeof targetValue === "object" &&
        !Array.isArray(targetValue)
      ) {
        result[key] = deepMerge(
          targetValue as Record<string, unknown>,
          sourceValue as Record<string, unknown>
        ) as T[Extract<keyof T, string>];
      } else {
        result[key] = sourceValue as T[Extract<keyof T, string>];
      }
    }
  }

  return result;
}
