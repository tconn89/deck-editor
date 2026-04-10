"use client";

import { useState } from "react";
import type { DeckIntent, StairIntent } from "@/lib/deck-editor/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, Plus } from "lucide-react";

interface IntentEditorProps {
  intent: DeckIntent;
  onChange: (intent: DeckIntent) => void;
}

export function IntentEditor({ intent, onChange }: IntentEditorProps) {
  const updateDeck = (field: keyof DeckIntent["deck"], value: number) => {
    onChange({
      ...intent,
      deck: { ...intent.deck, [field]: value },
    });
  };

  const updateFraming = (
    field: keyof DeckIntent["framing"],
    value: number | string
  ) => {
    onChange({
      ...intent,
      framing: { ...intent.framing, [field]: value },
    });
  };

  const updateBeam = (field: keyof DeckIntent["beam"], value: number) => {
    onChange({
      ...intent,
      beam: { ...intent.beam, [field]: value },
    });
  };

  const updatePosts = (field: keyof DeckIntent["posts"], value: number) => {
    onChange({
      ...intent,
      posts: { ...intent.posts, [field]: value },
    });
  };

  const toggleRailingSide = (side: "front" | "left" | "right" | "back") => {
    const newSides = intent.railing.sides.includes(side)
      ? intent.railing.sides.filter((s) => s !== side)
      : [...intent.railing.sides, side];
    onChange({
      ...intent,
      railing: { ...intent.railing, sides: newSides },
    });
  };

  const updateRailingMount = (mount: "inside" | "outside") => {
    onChange({
      ...intent,
      railing: { ...intent.railing, postMount: mount },
    });
  };

  const addStair = () => {
    const newStair: StairIntent = {
      id: `stairs_${Date.now()}`,
      side: "front",
      width: 36,
    };
    onChange({
      ...intent,
      stairs: [...intent.stairs, newStair],
    });
  };

  const updateStair = (index: number, updates: Partial<StairIntent>) => {
    const newStairs = [...intent.stairs];
    newStairs[index] = { ...newStairs[index], ...updates };
    onChange({
      ...intent,
      stairs: newStairs,
    });
  };

  const removeStair = (index: number) => {
    onChange({
      ...intent,
      stairs: intent.stairs.filter((_, i) => i !== index),
    });
  };

  return (
    <Card className="h-full overflow-auto">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Deck Properties</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Accordion type="multiple" defaultValue={["deck", "railing"]} className="w-full">
          {/* Deck Dimensions */}
          <AccordionItem value="deck">
            <AccordionTrigger className="text-sm font-medium">
              Dimensions
            </AccordionTrigger>
            <AccordionContent className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="width" className="text-xs">
                    Width (ft)
                  </Label>
                  <Input
                    id="width"
                    type="number"
                    value={intent.deck.width / 12}
                    onChange={(e) =>
                      updateDeck("width", parseFloat(e.target.value) * 12 || 0)
                    }
                    className="h-8"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="depth" className="text-xs">
                    Depth (ft)
                  </Label>
                  <Input
                    id="depth"
                    type="number"
                    value={intent.deck.depth / 12}
                    onChange={(e) =>
                      updateDeck("depth", parseFloat(e.target.value) * 12 || 0)
                    }
                    className="h-8"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="height" className="text-xs">
                  Height (ft)
                </Label>
                <Input
                  id="height"
                  type="number"
                  value={intent.deck.height / 12}
                  onChange={(e) =>
                    updateDeck("height", parseFloat(e.target.value) * 12 || 0)
                  }
                  className="h-8"
                />
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Framing */}
          <AccordionItem value="framing">
            <AccordionTrigger className="text-sm font-medium">
              Framing
            </AccordionTrigger>
            <AccordionContent className="space-y-3 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="joistSpacing" className="text-xs">
                  Joist Spacing (in)
                </Label>
                <Select
                  value={intent.framing.joistSpacing.toString()}
                  onValueChange={(v) => updateFraming("joistSpacing", parseInt(v))}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12">12"</SelectItem>
                    <SelectItem value="16">16" (Standard)</SelectItem>
                    <SelectItem value="24">24"</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="joistDirection" className="text-xs">
                  Joist Direction
                </Label>
                <Select
                  value={intent.framing.joistDirection}
                  onValueChange={(v) =>
                    updateFraming("joistDirection", v as "perpendicular" | "parallel")
                  }
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="perpendicular">Perpendicular</SelectItem>
                    <SelectItem value="parallel">Parallel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Beam & Posts */}
          <AccordionItem value="beam">
            <AccordionTrigger className="text-sm font-medium">
              Beam & Posts
            </AccordionTrigger>
            <AccordionContent className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="beamCount" className="text-xs">
                    Beam Count
                  </Label>
                  <Input
                    id="beamCount"
                    type="number"
                    min={1}
                    max={3}
                    value={intent.beam.count}
                    onChange={(e) =>
                      updateBeam("count", parseInt(e.target.value) || 1)
                    }
                    className="h-8"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="beamPlies" className="text-xs">
                    Beam Plies
                  </Label>
                  <Select
                    value={intent.beam.plies.toString()}
                    onValueChange={(v) => updateBeam("plies", parseInt(v))}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2">2-Ply</SelectItem>
                      <SelectItem value="3">3-Ply</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="postSpacing" className="text-xs">
                  Max Post Spacing (ft)
                </Label>
                <Input
                  id="postSpacing"
                  type="number"
                  value={intent.posts.maxSpacing / 12}
                  onChange={(e) =>
                    updatePosts("maxSpacing", parseFloat(e.target.value) * 12 || 96)
                  }
                  className="h-8"
                />
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Railing */}
          <AccordionItem value="railing">
            <AccordionTrigger className="text-sm font-medium">
              Railing
            </AccordionTrigger>
            <AccordionContent className="space-y-3 pt-2">
              <div className="space-y-2">
                <Label className="text-xs">Sides</Label>
                <div className="flex flex-wrap gap-2">
                  {(["front", "left", "right"] as const).map((side) => (
                    <Button
                      key={side}
                      variant={
                        intent.railing.sides.includes(side)
                          ? "default"
                          : "outline"
                      }
                      size="sm"
                      onClick={() => toggleRailingSide(side)}
                      className="capitalize h-7 px-3 text-xs"
                    >
                      {side}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">Post Mount</Label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Inside</span>
                  <Switch
                    checked={intent.railing.postMount === "outside"}
                    onCheckedChange={(checked) =>
                      updateRailingMount(checked ? "outside" : "inside")
                    }
                  />
                  <span className="text-xs text-muted-foreground">Outside</span>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Stairs */}
          <AccordionItem value="stairs">
            <AccordionTrigger className="text-sm font-medium">
              Stairs ({intent.stairs.length})
            </AccordionTrigger>
            <AccordionContent className="space-y-3 pt-2">
              {intent.stairs.map((stair, index) => (
                <div
                  key={stair.id}
                  className="p-3 border rounded-md space-y-2 bg-muted/30"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">Stair {index + 1}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeStair(index)}
                      className="h-6 w-6 p-0"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Side</Label>
                      <Select
                        value={stair.side}
                        onValueChange={(v) =>
                          updateStair(index, {
                            side: v as "front" | "left" | "right" | "back",
                          })
                        }
                      >
                        <SelectTrigger className="h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="front">Front</SelectItem>
                          <SelectItem value="left">Left</SelectItem>
                          <SelectItem value="right">Right</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Width (in)</Label>
                      <Input
                        type="number"
                        value={stair.width}
                        onChange={(e) =>
                          updateStair(index, {
                            width: parseInt(e.target.value) || 36,
                          })
                        }
                        className="h-7 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={addStair}
                className="w-full h-8"
              >
                <Plus className="h-3 w-3 mr-1" />
                Add Stair
              </Button>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}
