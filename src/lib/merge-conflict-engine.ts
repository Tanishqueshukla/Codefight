/**
 * Merge Conflict Generation Engine
 *
 * Takes clean code and introduces simulated merge conflicts
 * complete with <<<<<<< HEAD, =======, >>>>>>> markers.
 */

export interface Conflict {
  id: string;
  startLine: number;
  endLine: number;
  headContent: string;
  incomingContent: string;
  markersRemoved: boolean; // whether player has resolved this
}

export interface ConflictResult {
  conflictedCode: string;
  conflicts: Conflict[];
  difficulty: "easy" | "medium" | "hard";
}

/**
 * Generate a conflicting version of clean code.
 * Strategy: takes a function and produces two variations.
 */
export function generateMergeConflict(
  cleanCode: string,
  difficulty: "easy" | "medium" | "hard" = "medium"
): ConflictResult {
  const lines = cleanCode.split("\n");
  const numConflicts =
    difficulty === "easy" ? 1 : difficulty === "medium" ? 2 : 3;

  const conflicts: Conflict[] = [];
  const conflictMarkers = new Set<number>();

  // Find suitable line ranges to inject conflicts (function bodies, loops, etc.)
  const injectableRanges = findInjectableRanges(lines);

  // Pick random ranges to inject conflicts
  const selectedRanges = pickRandom(injectableRanges, Math.min(numConflicts, injectableRanges.length));

  const resultLines = [...lines];

  // Process from bottom to top to maintain line numbers
  selectedRanges.sort((a, b) => b.start - a.start);

  for (const range of selectedRanges) {
    const headVersion = lines.slice(range.start, range.end + 1).join("\n");
    const incomingVersion = generateIncomingVersion(
      lines.slice(range.start, range.end + 1),
      difficulty
    );

    const conflictId = crypto.randomUUID();

    const conflictBlock = [
      "<<<<<<< HEAD",
      headVersion,
      "=======",
      incomingVersion,
      ">>>>>>> incoming",
    ];

    conflicts.push({
      id: conflictId,
      startLine: range.start,
      endLine: range.start + 4 + (range.end - range.start) * 2,
      headContent: headVersion,
      incomingContent: incomingVersion,
      markersRemoved: false,
    });

    // Replace the original lines with the conflict block
    resultLines.splice(range.start, range.end - range.start + 1, ...conflictBlock);
  }

  return {
    conflictedCode: resultLines.join("\n"),
    conflicts,
    difficulty,
  };
}

function findInjectableRanges(
  lines: string[]
): { start: number; end: number }[] {
  const ranges: { start: number; end: number }[] = [];
  let braceDepth = 0;
  let blockStart = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const openBraces = (line.match(/\{/g) || []).length;
    const closeBraces = (line.match(/\}/g) || []).length;

    if (openBraces > 0 && braceDepth === 0) {
      blockStart = i;
    }

    braceDepth += openBraces - closeBraces;

    if (closeBraces > 0 && braceDepth === 0 && blockStart >= 0) {
      // Found a block - make sure it has at least 2 lines
      if (i - blockStart >= 2) {
        ranges.push({
          start: blockStart + 1, // skip the { line
          end: i - 1, // skip the } line
        });
      }
      blockStart = -1;
    }
  }

  return ranges;
}

function generateIncomingVersion(
  originalLines: string[],
  difficulty: "easy" | "medium" | "hard"
): string {
  const modified = [...originalLines];

  // Different mutation strategies based on difficulty
  const mutations = difficulty === "easy" ? 1 : difficulty === "medium" ? 2 : 3;

  for (let m = 0; m < mutations; m++) {
    const lineIdx = Math.floor(Math.random() * modified.length);
    const line = modified[lineIdx];

    // Skip empty lines or just braces
    if (!line.trim() || line.trim() === "}" || line.trim() === "{") continue;

    const operations = [
      () => {
        // Swap arithmetic operators
        modified[lineIdx] = line
          .replace(/\+/g, "§")
          .replace(/\*/g, "+")
          .replace(/§/g, "*");
      },
      () => {
        // Change variable name slightly
        modified[lineIdx] = line.replace(
          /([a-zA-Z_]\w*)(?=\s*[=;+\-*/),])/g,
          (match) => match + "2"
        );
      },
      () => {
        // Reverse a comparison
        modified[lineIdx] = line
          .replace(/>\s*/g, "< ")
          .replace(/<\s*/g, "> ");
      },
      () => {
        // Change return value
        modified[lineIdx] = line
          .replace(/return\s+(\d+)/, (_, num) => `return ${parseInt(num) * 2}`)
          .replace(/return\s+(\w+)\s*;/, "return $1 + 1;");
      },
    ];

    const op = operations[Math.floor(Math.random() * operations.length)];
    op();
  }

  return modified.join("\n");
}

function pickRandom<T>(arr: T[], count: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

/**
 * Validate that submitted code has no remaining conflict markers.
 */
export function hasRemainingMarkers(code: string): boolean {
  return (
    code.includes("<<<<<<<") ||
    code.includes("=======") ||
    code.includes(">>>>>>>")
  );
}

/**
 * Count how many conflict blocks remain unresolved.
 */
export function countRemainingConflicts(code: string): number {
  const matches = code.match(/<<<<<<< HEAD/g);
  return matches ? matches.length : 0;
}

/**
 * Simple syntax validation (JavaScript).
 */
export function validateJavaScriptSyntax(code: string): {
  valid: boolean;
  error?: string;
} {
  try {
    new Function(code);
    return { valid: true };
  } catch (e: any) {
    return { valid: false, error: e.message };
  }
}
