import { db } from "@/db";
import { snippets } from "@/db/schema";
import { NextResponse } from "next/server";

const seedSnippets = [
  {
    title: "Calculate Score",
    language: "javascript",
    initialCode: `function calculateScore(points, bonus) {
  return points * 2 + bonus;
}

function calculateScore(points, bonus) {
  return (points + bonus) * 1.5;
}`,
    solutionCode: `function calculateScore(points, bonus) {
  return points * 2 + bonus;
}`,
    conflictCount: 1,
    difficulty: "easy",
    description: "Merge two scoring functions into one correct implementation.",
    testCases: JSON.stringify([{ input: [10, 5], expected: 25 }]),
  },
  {
    title: "Filter Even Numbers",
    language: "javascript",
    initialCode: `function filterEvenNumbers(arr) {
  const result = [];
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] % 2 === 0) {
      result.push(arr[i]);
    }
  }
  return result;
}

function filterEvenNumbers(arr) {
  return arr.filter(num => num % 2 === 1);
}`,
    solutionCode: `function filterEvenNumbers(arr) {
  const result = [];
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] % 2 === 0) {
      result.push(arr[i]);
    }
  }
  return result;
}`,
    conflictCount: 1,
    difficulty: "easy",
    description: "Fix the filter function to return only even numbers.",
    testCases: JSON.stringify([{ input: [[1, 2, 3, 4, 5, 6]], expected: [2, 4, 6] }]),
  },
  {
    title: "User Greeting",
    language: "javascript",
    initialCode: `function greetUser(user) {
  if (user.isAdmin) {
    return "Welcome back, " + user.name + "!";
  } else {
    return "Hello, " + user.name + "!";
  }
}

function greetUser(user) {
  const greeting = user.isAdmin ? "Hi admin " : "Hey ";
  return greeting + user.name;
}

function greetUser(user) {
  return \`Welcome \${user.name}\`;
}`,
    solutionCode: `function greetUser(user) {
  if (user.isAdmin) {
    return "Welcome back, " + user.name + "!";
  } else {
    return "Hello, " + user.name + "!";
  }
}`,
    conflictCount: 2,
    difficulty: "medium",
    description: "Three versions of greetUser exist. Merge them into the correct admin-aware version.",
    testCases: JSON.stringify([
      { input: [{ name: "Alice", isAdmin: true }], expected: "Welcome back, Alice!" },
      { input: [{ name: "Bob", isAdmin: false }], expected: "Hello, Bob!" },
    ]),
  },
  {
    title: "Array Sum",
    language: "javascript",
    initialCode: `function sumArray(numbers) {
  let total = 0;
  for (let i = 0; i < numbers.length; i++) {
    total += numbers[i];
  }
  return total;
}

function sumArray(numbers) {
  return numbers.reduce((acc, n) => acc * n, 1);
}

function sumArray(numbers) {
  let total = 0;
  for (const n of numbers) {
    if (n > 0) total += n;
  }
  return total;
}`,
    solutionCode: `function sumArray(numbers) {
  let total = 0;
  for (let i = 0; i < numbers.length; i++) {
    total += numbers[i];
  }
  return total;
}`,
    conflictCount: 2,
    difficulty: "medium",
    description: "Three sumArray implementations conflict. Keep the one that sums ALL numbers.",
    testCases: JSON.stringify([{ input: [[1, 2, 3, 4, 5]], expected: 15 }]),
  },
  {
    title: "Nested Object Merge",
    language: "javascript",
    initialCode: `function mergeConfig(defaults, overrides) {
  const result = {};
  for (const key in defaults) {
    result[key] = defaults[key];
  }
  for (const key in overrides) {
    result[key] = overrides[key];
  }
  return result;
}

function mergeConfig(defaults, overrides) {
  return { ...defaults, ...overrides, deep: true };
}

function mergeConfig(defaults, overrides) {
  return Object.assign({}, defaults, overrides, { version: 2 });
}`,
    solutionCode: `function mergeConfig(defaults, overrides) {
  const result = {};
  for (const key in defaults) {
    result[key] = defaults[key];
  }
  for (const key in overrides) {
    result[key] = overrides[key];
  }
  return result;
}`,
    conflictCount: 3,
    difficulty: "hard",
    description: "Three mergeConfig implementations collide. Keep the simple shallow merge that doesn't add extra properties.",
    testCases: JSON.stringify([
      { input: [{ a: 1, b: 2 }, { b: 3, c: 4 }], expected: { a: 1, b: 3, c: 4 } },
    ]),
  },
];

export async function POST() {
  try {
    const inserted = await db.insert(snippets).values(seedSnippets).returning();
    return NextResponse.json({ message: `Seeded ${inserted.length} snippets`, snippets: inserted });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
