"use client";

import { useState } from "react";
import type { DeckIntent } from "@/lib/deck-editor/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Wand2, Loader2 } from "lucide-react";

interface TextPromptInputProps {
  currentIntent: DeckIntent;
  onIntentChange: (intent: DeckIntent) => void;
}

// Simple intent parser for demo purposes
// In production, this would call an LLM API
function parseTextToIntent(
  text: string,
  currentIntent: DeckIntent
): DeckIntent | null {
  const lowerText = text.toLowerCase();
  const newIntent = JSON.parse(JSON.stringify(currentIntent)) as DeckIntent;
  let hasChanges = false;

  // Parse deck dimensions
  const dimensionMatch = lowerText.match(
    /(\d+)\s*(?:x|by)\s*(\d+)(?:\s*(?:foot|feet|ft|'))?/
  );
  if (dimensionMatch) {
    const [, first, second] = dimensionMatch;
    // Assume format is depth x width (e.g., "12x20 deck" = 12' deep x 20' wide)
    newIntent.deck.depth = parseInt(first) * 12;
    newIntent.deck.width = parseInt(second) * 12;
    hasChanges = true;
  }

  // Parse height
  const heightMatch = lowerText.match(
    /(\d+)\s*(?:foot|feet|ft|')?\s*(?:high|tall|height)/
  );
  if (heightMatch) {
    newIntent.deck.height = parseInt(heightMatch[1]) * 12;
    hasChanges = true;
  }

  // Parse railing mount
  if (lowerText.includes("inside mount") || lowerText.includes("inside post")) {
    newIntent.railing.postMount = "inside";
    hasChanges = true;
  } else if (
    lowerText.includes("outside mount") ||
    lowerText.includes("outside post")
  ) {
    newIntent.railing.postMount = "outside";
    hasChanges = true;
  }

  // Parse stair side
  const stairSideMatch = lowerText.match(
    /stairs?\s+(?:on\s+)?(?:the\s+)?(left|right|front|back)/
  );
  if (stairSideMatch) {
    const side = stairSideMatch[1] as "left" | "right" | "front" | "back";
    if (newIntent.stairs.length > 0) {
      newIntent.stairs[0].side = side;
    } else {
      newIntent.stairs.push({
        id: `stairs_${Date.now()}`,
        side,
        width: 36,
      });
    }
    hasChanges = true;
  }

  // Parse stair width
  const stairWidthMatch = lowerText.match(
    /stairs?\s+(?:\w+\s+)*(\d+)\s*(?:inch|inches|in|")?(?:\s*wide)?/
  );
  if (stairWidthMatch && newIntent.stairs.length > 0) {
    newIntent.stairs[0].width = parseInt(stairWidthMatch[1]);
    hasChanges = true;
  }

  // Parse add stairs
  if (lowerText.includes("add stairs") || lowerText.includes("add stair")) {
    const addStairSideMatch = lowerText.match(
      /add\s+stairs?\s+(?:to\s+)?(?:the\s+)?(left|right|front|back)/
    );
    const side = addStairSideMatch
      ? (addStairSideMatch[1] as "left" | "right" | "front" | "back")
      : "front";
    
    // Check if stairs already exist on this side
    const existingStair = newIntent.stairs.find((s) => s.side === side);
    if (!existingStair) {
      newIntent.stairs.push({
        id: `stairs_${Date.now()}`,
        side,
        width: 36,
      });
      hasChanges = true;
    }
  }

  // Parse remove stairs
  if (lowerText.includes("remove stairs") || lowerText.includes("remove stair")) {
    const removeSideMatch = lowerText.match(
      /remove\s+stairs?\s+(?:from\s+)?(?:the\s+)?(left|right|front|back)/
    );
    if (removeSideMatch) {
      const side = removeSideMatch[1];
      newIntent.stairs = newIntent.stairs.filter((s) => s.side !== side);
    } else {
      newIntent.stairs = [];
    }
    hasChanges = true;
  }

  // Parse joist spacing
  const joistMatch = lowerText.match(/(\d+)\s*(?:inch|in|")?\s*joist/);
  if (joistMatch) {
    const spacing = parseInt(joistMatch[1]);
    if ([12, 16, 24].includes(spacing)) {
      newIntent.framing.joistSpacing = spacing;
      hasChanges = true;
    }
  }

  // Parse railing sides
  if (lowerText.includes("railing on")) {
    const railingSides: ("front" | "left" | "right")[] = [];
    if (lowerText.includes("front")) railingSides.push("front");
    if (lowerText.includes("left")) railingSides.push("left");
    if (lowerText.includes("right")) railingSides.push("right");
    if (railingSides.length > 0) {
      newIntent.railing.sides = railingSides;
      hasChanges = true;
    }
  }

  // Parse no railing
  if (lowerText.includes("no railing") || lowerText.includes("remove railing")) {
    newIntent.railing.sides = [];
    hasChanges = true;
  }

  return hasChanges ? newIntent : null;
}

export function TextPromptInput({
  currentIntent,
  onIntentChange,
}: TextPromptInputProps) {
  const [prompt, setPrompt] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!prompt.trim()) return;

    setIsProcessing(true);
    setError(null);

    // Simulate processing delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    try {
      const newIntent = parseTextToIntent(prompt, currentIntent);
      if (newIntent) {
        onIntentChange(newIntent);
        setPrompt("");
      } else {
        setError(
          "Could not understand the request. Try commands like: '12x20 deck', 'stairs on left', 'inside mount railing posts'"
        );
      }
    } catch {
      setError("Failed to process the request. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const examples = [
    "Create a 12x20 deck, 8 feet high",
    "Move stairs to the left side",
    "Change to inside mount railing posts",
    "Make stairs 48 inches wide",
    "Add stairs to the front",
    "16 inch joist spacing",
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Wand2 className="h-4 w-4" />
          Text Commands
        </CardTitle>
        <CardDescription className="text-xs">
          Describe changes in natural language
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea
          placeholder="e.g., Create a 12x20 deck with stairs on the right..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          className="min-h-[80px] text-sm resize-none"
        />
        {error && (
          <p className="text-xs text-destructive">{error}</p>
        )}
        <Button
          onClick={handleSubmit}
          disabled={!prompt.trim() || isProcessing}
          className="w-full"
          size="sm"
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            "Apply Changes"
          )}
        </Button>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium">
            Example commands:
          </p>
          <div className="flex flex-wrap gap-1">
            {examples.map((example) => (
              <button
                key={example}
                onClick={() => setPrompt(example)}
                className="text-xs px-2 py-1 rounded-md bg-muted hover:bg-muted/80 transition-colors"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
