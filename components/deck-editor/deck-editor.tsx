"use client";

import { useState, useEffect, useRef } from "react";
import { useDeckProject } from "@/hooks/use-deck-project";
import { DeckRenderer } from "./deck-renderer";
import { IntentEditor } from "./intent-editor";
import { TextPromptInput } from "./text-prompt-input";
import { Legend } from "./legend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  RotateCcw,
  Save,
  PanelLeftClose,
  PanelLeft,
  ZoomIn,
  ZoomOut,
  Maximize,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Spinner } from "@/components/ui/spinner";

export function DeckEditor() {
  const {
    project,
    isLoading,
    updateIntent,
    resetProject,
    setProjectName,
  } = useDeckProject();
  
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const rendererRef = useRef<HTMLDivElement>(null);
  const [rendererSize, setRendererSize] = useState({ width: 800, height: 600 });

  // Measure renderer container
  useEffect(() => {
    if (!rendererRef.current) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setRendererSize({ width, height });
      }
    });

    observer.observe(rendererRef.current);
    return () => observer.disconnect();
  }, [sidebarOpen]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="h-8 w-8" />
          <p className="text-muted-foreground">Loading deck editor...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <p className="text-muted-foreground">Failed to load project</p>
      </div>
    );
  }

  const handleNameSave = () => {
    if (editName.trim()) {
      setProjectName(editName.trim());
    }
    setIsEditing(false);
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      {sidebarOpen && (
        <aside className="w-80 border-r bg-card flex flex-col">
          <div className="p-4 border-b flex items-center justify-between">
            <div className="flex-1">
              {isEditing ? (
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onBlur={handleNameSave}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleNameSave();
                    if (e.key === "Escape") setIsEditing(false);
                  }}
                  className="h-8 text-sm font-semibold"
                  autoFocus
                />
              ) : (
                <button
                  onClick={() => {
                    setEditName(project.name);
                    setIsEditing(true);
                  }}
                  className="text-sm font-semibold hover:text-primary transition-colors text-left"
                >
                  {project.name}
                </button>
              )}
              <p className="text-xs text-muted-foreground mt-0.5">
                Last updated:{" "}
                {new Date(project.updatedAt).toLocaleTimeString()}
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-auto">
            <Tabs defaultValue="properties" className="w-full">
              <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-9">
                <TabsTrigger
                  value="properties"
                  className="rounded-none data-[state=active]:border-b-2 data-[state=active]:border-primary text-xs"
                >
                  Properties
                </TabsTrigger>
                <TabsTrigger
                  value="text"
                  className="rounded-none data-[state=active]:border-b-2 data-[state=active]:border-primary text-xs"
                >
                  Text Input
                </TabsTrigger>
              </TabsList>
              <TabsContent value="properties" className="m-0">
                <div className="p-3">
                  <IntentEditor
                    intent={project.intent}
                    onChange={updateIntent}
                  />
                </div>
              </TabsContent>
              <TabsContent value="text" className="m-0">
                <div className="p-3">
                  <TextPromptInput
                    currentIntent={project.intent}
                    onIntentChange={updateIntent}
                  />
                </div>
              </TabsContent>
            </Tabs>
          </div>

          <div className="p-3 border-t space-y-3">
            <Legend />
            <Button
              variant="outline"
              size="sm"
              onClick={resetProject}
              className="w-full"
            >
              <RotateCcw className="h-3 w-3 mr-2" />
              Reset to Default
            </Button>
          </div>
        </aside>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {/* Toolbar */}
        <header className="h-12 border-b flex items-center justify-between px-4 bg-card">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="h-8 w-8 p-0"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeft className="h-4 w-4" />
              )}
            </Button>
            <span className="text-sm font-medium">Deck Editor</span>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground mr-2">
              {Math.round(project.intent.deck.width / 12)}' x{" "}
              {Math.round(project.intent.deck.depth / 12)}' Deck
            </span>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Maximize className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* Renderer */}
        <div ref={rendererRef} className="flex-1 p-4 bg-muted/30">
          <DeckRenderer
            geometry={project.geometry}
            width={rendererSize.width - 32}
            height={rendererSize.height - 32}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>

        {/* Selection Info */}
        {selectedId && (
          <div className="h-10 border-t bg-card px-4 flex items-center">
            <span className="text-xs text-muted-foreground">
              Selected: <span className="font-medium text-foreground">{selectedId}</span>
            </span>
          </div>
        )}
      </main>
    </div>
  );
}
