import { formatClockTime } from "../../lib/clock";

export type SheetGame = "times" | "add" | "time" | "money" | "count" | "place" | "shapes" | "fractions" | "measure" | "phonics" | "problems" | "variables" | "graphs" | "share" | "grid" | "patterns" | "signs" | "jumps" | "ticks" | "minute";

export interface CoinCounts {
  penny?: number;
  nickel?: number;
  dime?: number;
  quarter?: number;
  dollar?: number;
}

export interface StaticItem {
  prompt: string;
  answer: string;
  /** Optional mid-page skill label, e.g. "The 2s" on a mixed times sheet. */
  heading?: string;
  clock?: { hours: number; minutes: number };
  pile?: CoinCounts;
  /** Price in cents when the child pays with $1. */
  changeFromDollar?: number;
}

export interface StaticSheet {
  slug: string;
  title: string;
  description: string;
  h1: string;
  game: SheetGame;
  /** Game levels the items practice. The title's grade range comes from these. */
  levels: readonly string[];
  items: StaticItem[];
}

const COIN_WORDS: Record<keyof CoinCounts, [string, string]> = {
  dollar: ["dollar", "dollars"],
  quarter: ["quarter", "quarters"],
  dime: ["dime", "dimes"],
  nickel: ["nickel", "nickels"],
  penny: ["penny", "pennies"],
};

export function coinCents(pile: CoinCounts): number {
  return (
    (pile.penny ?? 0) +
    (pile.nickel ?? 0) * 5 +
    (pile.dime ?? 0) * 10 +
    (pile.quarter ?? 0) * 25 +
    (pile.dollar ?? 0) * 100
  );
}

export function formatMoney(cents: number): string {
  const safe = Math.max(0, Math.floor(cents));
  if (safe < 100) return `${safe}¢`;
  const dollars = Math.floor(safe / 100);
  const rest = safe % 100;
  if (rest === 0) return `$${dollars}`;
  return `$${dollars}.${String(rest).padStart(2, "0")}`;
}

export function describeCoins(pile: CoinCounts): string {
  const order: (keyof CoinCounts)[] = ["dollar", "quarter", "dime", "nickel", "penny"];
  const parts: string[] = [];
  for (const kind of order) {
    const n = pile[kind] ?? 0;
    if (n <= 0) continue;
    const labels = COIN_WORDS[kind];
    parts.push(`${n} ${n === 1 ? labels[0] : labels[1]}`);
  }
  if (parts.length === 0) return "no coins";
  if (parts.length === 1) return parts[0]!;
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

function timesSheet(factor: number): StaticSheet {
  // 2s, 5s, and 10s are the grade 2 level. The other tables start in grade 3.
  const early = factor === 2 || factor === 5 || factor === 10;
  const level = early ? "twos" : factor <= 5 ? "mix" : "toTen";
  const grade = early ? "2" : "3";
  const items: StaticItem[] = [];
  for (let n = 1; n <= 10; n++) {
    items.push({ prompt: `${factor} × ${n} =`, answer: String(factor * n) });
  }
  return {
    slug: `multiplication-${factor}s`,
    title: `Free Multiplication by ${factor}s Worksheet (Grade ${grade}) | Squishee Academy`,
    description: `Print a free ${factor}s times table for grade ${grade}. Ten problems, an answer key, and no signup.`,
    h1: `Multiplication by ${factor}s`,
    game: "times",
    levels: [level],
    items,
  };
}

function arithmeticSheet(
  spec: Omit<StaticSheet, "items" | "game"> & { game: "add" },
  rows: Array<[number, number, "+" | "-"]>,
): StaticSheet {
  return {
    ...spec,
    items: rows.map(([a, b, op]) => {
      const sign = op === "+" ? "+" : "−";
      const answer = op === "+" ? a + b : a - b;
      return { prompt: `${a} ${sign} ${b} =`, answer: String(answer) };
    }),
  };
}

function timeSheet(spec: Omit<StaticSheet, "items" | "game">, clocks: Array<[number, number]>): StaticSheet {
  return {
    ...spec,
    game: "time",
    items: clocks.map(([hours, minutes]) => ({
      prompt: "What time is it?",
      answer: formatClockTime(hours, minutes),
      clock: { hours, minutes },
    })),
  };
}

function countItem(pile: CoinCounts): StaticItem {
  return {
    prompt: `Count the coins: ${describeCoins(pile)}.`,
    answer: formatMoney(coinCents(pile)),
    pile,
  };
}

function changeItem(price: number): StaticItem {
  return {
    prompt: `You pay with $1. The price is ${price}¢. How much change?`,
    answer: formatMoney(100 - price),
    changeFromDollar: price,
  };
}

function moneySheet(spec: Omit<StaticSheet, "items" | "game">, items: StaticItem[]): StaticSheet {
  return { ...spec, game: "money", items };
}

const MIXED_PRODUCTS: Array<[number, number]> = [
  [3, 4],
  [6, 7],
  [8, 2],
  [5, 9],
  [4, 8],
  [7, 6],
  [9, 3],
  [2, 8],
  [6, 5],
  [9, 9],
  [4, 7],
  [8, 6],
];

export const WORKSHEETS: readonly StaticSheet[] = [
  {
    slug: "multiplication-facts",
    title: "Free Multiplication Facts by Table Worksheet (Grades 2–4) | Squishee Academy",
    description: "Print a free times tables worksheet for grades 2–4. Multiplication facts by table, a few factor questions, and an answer key. No signup.",
    h1: "Multiplication facts by table",
    game: "times",
    levels: ["twos", "mix", "toTen", "factors"],
    items: [
      { heading: "The 2s", prompt: "2 × 3 =", answer: "6" },
      { prompt: "2 × 4 =", answer: "8" },
      { prompt: "2 × 6 =", answer: "12" },
      { prompt: "2 × 7 =", answer: "14" },
      { prompt: "2 × 8 =", answer: "16" },
      { prompt: "2 × 9 =", answer: "18" },
      { heading: "The 5s and 10s", prompt: "5 × 3 =", answer: "15" },
      { prompt: "5 × 6 =", answer: "30" },
      { prompt: "5 × 8 =", answer: "40" },
      { prompt: "10 × 4 =", answer: "40" },
      { prompt: "10 × 7 =", answer: "70" },
      { prompt: "10 × 9 =", answer: "90" },
      { heading: "The 3s", prompt: "3 × 3 =", answer: "9" },
      { prompt: "3 × 4 =", answer: "12" },
      { prompt: "3 × 6 =", answer: "18" },
      { prompt: "3 × 7 =", answer: "21" },
      { prompt: "3 × 8 =", answer: "24" },
      { prompt: "3 × 9 =", answer: "27" },
      { heading: "The 4s", prompt: "4 × 4 =", answer: "16" },
      { prompt: "4 × 5 =", answer: "20" },
      { prompt: "4 × 6 =", answer: "24" },
      { prompt: "4 × 7 =", answer: "28" },
      { prompt: "4 × 8 =", answer: "32" },
      { prompt: "4 × 9 =", answer: "36" },
      { heading: "The 6s and 7s", prompt: "6 × 6 =", answer: "36" },
      { prompt: "6 × 7 =", answer: "42" },
      { prompt: "6 × 8 =", answer: "48" },
      { prompt: "7 × 7 =", answer: "49" },
      { prompt: "7 × 8 =", answer: "56" },
      { prompt: "7 × 9 =", answer: "63" },
      { heading: "The 8s and 9s", prompt: "8 × 5 =", answer: "40" },
      { prompt: "8 × 7 =", answer: "56" },
      { prompt: "8 × 8 =", answer: "64" },
      { prompt: "8 × 9 =", answer: "72" },
      { prompt: "9 × 6 =", answer: "54" },
      { prompt: "9 × 9 =", answer: "81" },
      { heading: "Factors", prompt: "Which is a factor of 24: 5, 6, 7, or 9?", answer: "6" },
      { prompt: "Which is a factor of 18: 4, 5, 6, or 8?", answer: "6" },
    ],
  },
  moneySheet(
    {
      slug: "coins-and-bills",
      title: "Free Coins and Bills Worksheet (Grades 1–2) | Squishee Academy",
      description: "Print a free money worksheet for grades 1–2. Count coins and bills, make change from a dollar, and check the answer key. No signup.",
      h1: "Coins and bills",
      levels: ["count", "change", "dollars"],
    },
    [
      countItem({ penny: 6 }),
      countItem({ nickel: 2, penny: 3 }),
      countItem({ dime: 1, nickel: 1, penny: 2 }),
      countItem({ quarter: 1, dime: 1, penny: 4 }),
      countItem({ quarter: 2, nickel: 1 }),
      countItem({ dollar: 1 }),
      countItem({ dollar: 1, quarter: 1, dime: 1 }),
      countItem({ dollar: 2, nickel: 1, penny: 3 }),
      changeItem(35),
      changeItem(70),
    ],
  ),
  timeSheet(
    {
      slug: "clock-faces",
      title: "Free Clock Faces Worksheet (Grades 1–2) | Squishee Academy",
      description: "Print a free telling-time worksheet for grades 1–2. Analog clock faces to the half hour, quarter hour, and five minutes, with an answer key. No signup.",
      h1: "Clock faces",
      levels: ["half", "quarter", "fives"],
    },
    [
      [2, 30],
      [6, 0],
      [4, 15],
      [9, 45],
      [11, 30],
      [1, 5],
      [7, 20],
      [3, 40],
      [8, 10],
      [12, 55],
      [5, 15],
      [10, 35],
    ],
  ),
  timesSheet(2),

  timesSheet(3),
  timesSheet(4),
  timesSheet(5),
  timesSheet(6),
  timesSheet(7),
  timesSheet(8),
  timesSheet(9),
  timesSheet(10),
  {
    slug: "multiplication-mixed",
    title: "Free Mixed Multiplication Worksheet (Grade 3) | Squishee Academy",
    description: "Print a free mixed times table worksheet for grade 3. Facts through the 9s, with an answer key. No signup.",
    h1: "Mixed multiplication facts",
    game: "times",
    levels: ["toTen"],
    items: MIXED_PRODUCTS.map(([a, b]) => ({ prompt: `${a} × ${b} =`, answer: String(a * b) })),
  },
  arithmeticSheet(
    {
      slug: "addition-within-10",
      title: "Free Addition Within 10 Worksheet (Kindergarten) | Squishee Academy",
      description: "Print a free addition worksheet for sums within 10. Made for kindergarten, with an answer key. No signup.",
      h1: "Addition within 10",
      game: "add",
      levels: ["within10"],
    },
    [
      [2, 3, "+"],
      [4, 4, "+"],
      [1, 6, "+"],
      [5, 5, "+"],
      [3, 7, "+"],
      [0, 8, "+"],
      [2, 6, "+"],
      [4, 1, "+"],
      [9, 1, "+"],
      [3, 2, "+"],
    ],
  ),
  arithmeticSheet(
    {
      slug: "addition-within-20",
      title: "Free Addition Within 20 Worksheet (Grade 1) | Squishee Academy",
      description: "Print a free addition worksheet for sums within 20. Grade 1, with an answer key. No signup.",
      h1: "Addition within 20",
      game: "add",
      levels: ["within20"],
    },
    [
      [9, 8, "+"],
      [7, 6, "+"],
      [12, 5, "+"],
      [11, 8, "+"],
      [4, 13, "+"],
      [15, 4, "+"],
      [6, 9, "+"],
      [10, 10, "+"],
      [8, 7, "+"],
      [14, 3, "+"],
    ],
  ),
  arithmeticSheet(
    {
      slug: "subtraction-within-10",
      title: "Free Subtraction Within 10 Worksheet (Kindergarten) | Squishee Academy",
      description: "Print a free subtraction worksheet for facts within 10. Kindergarten, with an answer key. No signup.",
      h1: "Subtraction within 10",
      game: "add",
      levels: ["within10"],
    },
    [
      [9, 4, "-"],
      [8, 3, "-"],
      [7, 2, "-"],
      [10, 6, "-"],
      [6, 1, "-"],
      [5, 0, "-"],
      [8, 8, "-"],
      [9, 5, "-"],
      [7, 4, "-"],
      [10, 7, "-"],
    ],
  ),
  arithmeticSheet(
    {
      slug: "subtraction-within-20",
      title: "Free Subtraction Within 20 Worksheet (Grade 1) | Squishee Academy",
      description: "Print a free subtraction worksheet for facts within 20. Grade 1, with an answer key. No signup.",
      h1: "Subtraction within 20",
      game: "add",
      levels: ["within20"],
    },
    [
      [15, 7, "-"],
      [18, 9, "-"],
      [20, 8, "-"],
      [14, 6, "-"],
      [13, 5, "-"],
      [16, 9, "-"],
      [12, 4, "-"],
      [19, 11, "-"],
      [17, 8, "-"],
      [11, 3, "-"],
    ],
  ),
  arithmeticSheet(
    {
      slug: "addition-and-subtraction",
      title: "Free Addition and Subtraction Worksheet (Grade 1) | Squishee Academy",
      description: "Print a free mixed addition and subtraction worksheet for grade 1. Facts stay within 20, with an answer key. No signup.",
      h1: "Addition and subtraction",
      game: "add",
      levels: ["within20"],
    },
    [
      [8, 5, "+"],
      [12, 4, "-"],
      [6, 7, "+"],
      [15, 6, "-"],
      [9, 9, "+"],
      [11, 2, "-"],
      [4, 8, "+"],
      [18, 9, "-"],
      [7, 3, "+"],
      [16, 7, "-"],
    ],
  ),
  timeSheet(
    {
      slug: "telling-time-to-the-hour",
      title: "Free Telling Time to the Hour Worksheet (Kindergarten) | Squishee Academy",
      description: "Print a free o'clock worksheet for kindergarten. Analog clocks and an answer key. No signup.",
      h1: "Telling time to the hour",
      levels: ["hour"],
    },
    [
      [1, 0],
      [3, 0],
      [6, 0],
      [9, 0],
      [12, 0],
      [4, 0],
      [7, 0],
      [10, 0],
      [2, 0],
      [8, 0],
    ],
  ),
  timeSheet(
    {
      slug: "telling-time-half-hour",
      title: "Free Half Hour Worksheet (Grade 1) | Squishee Academy",
      description: "Print a free half-hour clock worksheet for grade 1. Analog clocks and an answer key. No signup.",
      h1: "Telling time to the half hour",
      levels: ["half"],
    },
    [
      [1, 30],
      [2, 30],
      [4, 30],
      [5, 30],
      [7, 30],
      [8, 30],
      [10, 30],
      [11, 30],
      [3, 30],
      [6, 30],
    ],
  ),
  timeSheet(
    {
      slug: "telling-time-quarter-hour",
      title: "Free Quarter Hour Worksheet (Grade 2) | Squishee Academy",
      description: "Print a free quarter-hour clock worksheet for grade 2. :00, :15, :30, and :45, with an answer key. No signup.",
      h1: "Telling time to the quarter hour",
      levels: ["quarter"],
    },
    [
      [12, 0],
      [12, 15],
      [12, 30],
      [12, 45],
      [3, 15],
      [6, 30],
      [9, 45],
      [1, 0],
      [7, 15],
      [10, 45],
    ],
  ),
  timeSheet(
    {
      slug: "telling-time-five-minutes",
      title: "Free Telling Time to Five Minutes Worksheet (Grade 2) | Squishee Academy",
      description: "Print a free five-minute clock worksheet for grade 2. Analog clocks and an answer key. No signup.",
      h1: "Telling time to five minutes",
      levels: ["fives"],
    },
    [
      [1, 5],
      [2, 10],
      [3, 15],
      [4, 20],
      [5, 25],
      [6, 30],
      [7, 35],
      [8, 40],
      [9, 45],
      [10, 50],
      [11, 55],
      [12, 0],
    ],
  ),
  moneySheet(
    {
      slug: "counting-coins",
      title: "Free Counting Coins Worksheet (Grade 1) | Squishee Academy",
      description: "Print a free coin-counting worksheet for grade 1. Pennies, nickels, dimes, and quarters, with an answer key. No signup.",
      h1: "Counting coins",
      levels: ["count"],
    },
    [
      countItem({ quarter: 1, dime: 1, penny: 3 }),
      countItem({ dime: 2, nickel: 1 }),
      countItem({ quarter: 2 }),
      countItem({ nickel: 3, penny: 4 }),
      countItem({ dime: 1, nickel: 2, penny: 2 }),
      countItem({ quarter: 1, nickel: 1, penny: 1 }),
      countItem({ dime: 3 }),
      countItem({ quarter: 3, dime: 1 }),
      countItem({ nickel: 4 }),
      countItem({ quarter: 1, dime: 2, nickel: 1 }),
    ],
  ),
  moneySheet(
    {
      slug: "counting-pennies-and-nickels",
      title: "Free Pennies and Nickels Worksheet (Grade 1) | Squishee Academy",
      description: "Print a free pennies and nickels worksheet for grade 1. Count the coins and check the answer key. No signup.",
      h1: "Counting pennies and nickels",
      levels: ["count"],
    },
    [
      countItem({ penny: 4 }),
      countItem({ nickel: 1 }),
      countItem({ nickel: 1, penny: 3 }),
      countItem({ nickel: 2 }),
      countItem({ nickel: 2, penny: 4 }),
      countItem({ penny: 8 }),
      countItem({ nickel: 3, penny: 2 }),
      countItem({ nickel: 4, penny: 1 }),
      countItem({ nickel: 1, penny: 1 }),
      countItem({ nickel: 3 }),
    ],
  ),
  moneySheet(
    {
      slug: "counting-dimes-and-quarters",
      title: "Free Dimes and Quarters Worksheet (Grade 1) | Squishee Academy",
      description: "Print a free dimes and quarters worksheet for grade 1. An answer key is on the page. No signup.",
      h1: "Counting dimes and quarters",
      levels: ["count"],
    },
    [
      countItem({ dime: 1 }),
      countItem({ quarter: 1 }),
      countItem({ dime: 2 }),
      countItem({ quarter: 1, dime: 1 }),
      countItem({ quarter: 2 }),
      countItem({ dime: 4 }),
      countItem({ quarter: 1, dime: 2 }),
      countItem({ quarter: 3 }),
      countItem({ dime: 3, quarter: 1 }),
      countItem({ quarter: 2, dime: 1 }),
    ],
  ),
  moneySheet(
    {
      slug: "making-change",
      title: "Free Making Change Worksheet (Grade 2) | Squishee Academy",
      description: "Print a free making-change worksheet for grade 2. Pay with one dollar and find the change. Answer key included. No signup.",
      h1: "Making change from a dollar",
      levels: ["change"],
    },
    [65, 40, 25, 99, 30, 10, 80, 45, 15, 50].map(changeItem),
  ),
  moneySheet(
    {
      slug: "dollars-and-cents",
      title: "Free Dollars and Cents Worksheet (Grade 2) | Squishee Academy",
      description: "Print a free dollars and cents worksheet for grade 2. Dollar bills and coins, with an answer key. No signup.",
      h1: "Dollars and cents",
      levels: ["dollars"],
    },
    [
      countItem({ dollar: 1 }),
      countItem({ dollar: 1, quarter: 1 }),
      countItem({ dollar: 1, dime: 2, nickel: 1 }),
      countItem({ dollar: 1, penny: 8 }),
      countItem({ dollar: 2 }),
      countItem({ dollar: 1, quarter: 2, dime: 1 }),
      countItem({ dollar: 1, nickel: 3 }),
      countItem({ dollar: 2, dime: 1 }),
      countItem({ dollar: 1, quarter: 1, penny: 2 }),
      countItem({ dollar: 1, dime: 1, nickel: 1, penny: 3 }),
    ],
  ),
  {
    slug: "counting-to-20",
    title: "Free Counting to 20 Worksheet (K–1) | Squishee Academy",
    description: "Print a free counting worksheet for kindergarten and grade 1. Count to 20, compare more and less, and find the number before and after. Answer key included. No signup.",
    h1: "Counting to 20",
    game: "count",
    levels: ["to20", "compare", "neighbor"],
    items: [
      { prompt: "Count the stars: ★★", answer: "2" },
      { prompt: "Count the stars: ★★★★", answer: "4" },
      { prompt: "Count the stars: ★★★★★★★", answer: "7" },
      { prompt: "Count the stars: ★★★★★★★★★★", answer: "10" },
      { prompt: "Count the stars: ★★★★★★★★★★★★★★★", answer: "15" },
      { prompt: "What number comes after 6?", answer: "7" },
      { prompt: "What number comes after 14?", answer: "15" },
      { prompt: "What number comes before 9?", answer: "8" },
      { prompt: "Which is more, 3 or 8?", answer: "8" },
      { prompt: "Which is less, 4 or 1?", answer: "1" },
    ],
  },
  {
    slug: "place-value-blocks",
    title: "Free Place Value Worksheet (Grades 1–3) | Squishee Academy",
    description: "Print a free place value worksheet for grades 1–3. Tens and ones, expanded form, comparing numbers, and rounding to 10 and 100. Answer key included. No signup.",
    h1: "Place value blocks",
    game: "place",
    levels: ["blocks", "expanded", "compare", "round10", "round100"],
    items: [
      { prompt: "3 tens and 4 ones =", answer: "34" },
      { prompt: "6 tens and 0 ones =", answer: "60" },
      { prompt: "Write 47 in expanded form.", answer: "40 + 7" },
      { prompt: "Write 305 in expanded form.", answer: "300 + 0 + 5" },
      { prompt: "Which is greater, 28 or 82?", answer: "82" },
      { prompt: "Which is less, 19 or 91?", answer: "19" },
      { prompt: "Round 46 to the nearest 10.", answer: "50" },
      { prompt: "Round 32 to the nearest 10.", answer: "30" },
      { prompt: "Round 250 to the nearest 100.", answer: "300" },
      { prompt: "Round 640 to the nearest 100.", answer: "600" },
    ],
  },
  {
    slug: "naming-shapes",
    title: "Free Shapes Worksheet (Pre-K–4) | Squishee Academy",
    description: "Print a free shapes worksheet for Pre-K through grade 4. Name flat and solid shapes, count sides, tile a rectangle, and find lines of symmetry. Answer key included. No signup.",
    h1: "Naming shapes",
    game: "shapes",
    levels: ["flat", "solid", "sides", "rows", "fold"],
    items: [
      { prompt: "Name the flat shape with 3 sides.", answer: "triangle" },
      { prompt: "Name the flat shape with 4 equal sides.", answer: "square" },
      { prompt: "Name the flat shape with no corners.", answer: "circle" },
      { prompt: "Name the flat shape with 4 sides that is longer than it is tall.", answer: "rectangle" },
      { prompt: "Name the solid that rolls every way.", answer: "sphere" },
      { prompt: "Name the solid with a point and a round base.", answer: "cone" },
      { prompt: "Name the solid with 6 square faces.", answer: "cube" },
      { prompt: "How many sides does a pentagon have?", answer: "5" },
      { prompt: "How many sides does a hexagon have?", answer: "6" },
      { prompt: "How many lines of symmetry does a square have?", answer: "4" },
      { prompt: "A rectangle has 2 rows of 3 squares. How many squares?", answer: "6" },
      { prompt: "A rectangle has 3 rows of 4 squares. How many squares?", answer: "12" },
      { prompt: "A cube net is made of squares. How many squares?", answer: "6" },
      { prompt: "Name the quadrilateral with 4 equal sides and 4 square corners.", answer: "square" },
      { prompt: "The star sits over the box. Name the position.", answer: "above" },
      { prompt: "1 of 3 equal parts is shaded. What unit fraction?", answer: "1/3" },
    ],
  },
  {
    slug: "fractions-of-a-whole",
    title: "Free Fractions Worksheet (Grades 1–3) | Squishee Academy",
    description: "Print a free fractions worksheet for grades 1–3. Parts of a whole, unit fractions, comparing fractions, and equivalent fractions. Answer key included. No signup.",
    h1: "Fractions of a whole",
    game: "fractions",
    levels: ["parts", "unit", "compare", "equivalent"],
    items: [
      { prompt: "1 of 2 equal parts are shaded. What fraction?", answer: "1/2" },
      { prompt: "1 of 4 equal parts are shaded. What fraction?", answer: "1/4" },
      { prompt: "3 of 4 equal parts are shaded. What fraction?", answer: "3/4" },
      { prompt: "2 of 4 equal parts are shaded. What fraction?", answer: "2/4" },
      { prompt: "1 of 3 equal parts is shaded. What unit fraction?", answer: "1/3" },
      { prompt: "1 of 8 equal parts is shaded. What unit fraction?", answer: "1/8" },
      { prompt: "Which is greater, 1/4 or 3/4?", answer: "3/4" },
      { prompt: "Which is greater, 1/8 or 1/2?", answer: "1/2" },
      { prompt: "Which fraction matches 1/2?", answer: "2/4" },
      { prompt: "Which fraction matches 1/3?", answer: "2/6" },
    ],
  },
  {
    slug: "measuring-length",
    title: "Free Measurement Worksheet (K–3) | Squishee Academy",
    description: "Print a free measurement worksheet for kindergarten through grade 3. Compare length, read a ruler, read a graph, and find how many more. Answer key included. No signup.",
    h1: "Measuring length",
    game: "measure",
    levels: ["compare", "picture", "ruler", "more"],
    items: [
      { prompt: "Which is longer, 3 units or 7 units?", answer: "7" },
      { prompt: "Which is shorter, 9 units or 4 units?", answer: "4" },
      { prompt: "Which is longer, 6 units or 2 units?", answer: "6" },
      { prompt: "The ribbon goes from 0 to 5 on the ruler. How many inches?", answer: "5" },
      { prompt: "The ribbon goes from 0 to 8 on the ruler. How many inches?", answer: "8" },
      { prompt: "The ribbon goes from 0 to 12 on the ruler. How many inches?", answer: "12" },
      { prompt: "The graph shows 🍎🍎🍎🍎 apples. How many apples?", answer: "4" },
      { prompt: "The graph shows ▮▮▮▮▮▮ apples. How many apples?", answer: "6" },
      { prompt: "There are 6 cats and 2 dogs. How many more cats?", answer: "4" },
      { prompt: "There are 8 cats and 3 dogs. How many more cats?", answer: "5" },
    ],
  },
  {
    slug: "phonics-beginning-sounds",
    title: "Free Phonics Worksheet (K–2) | Squishee Academy",
    description: "Print a free phonics worksheet for kindergarten through grade 2. Beginning sounds, rhymes, and CVC blending. Answer key included. No signup.",
    h1: "Beginning sounds",
    game: "phonics",
    levels: ["begin", "rhyme", "cvc"],
    items: [
      { prompt: "Which word starts with the mmm sound: moon, sun, pig, dog?", answer: "moon" },
      { prompt: "Which word starts with the sss sound: moon, sun, pig, dog?", answer: "sun" },
      { prompt: "Which word starts with the puh sound: moon, sun, pig, dog?", answer: "pig" },
      { prompt: "Which word starts with the aaa sound: apple, egg, igloo, octopus?", answer: "apple" },
      { prompt: "Which word rhymes with cat: hat, pig, sun, dog?", answer: "hat" },
      { prompt: "Which word rhymes with pig: wig, cat, sun, dog?", answer: "wig" },
      { prompt: "Which word rhymes with hop: top, cat, sun, dog?", answer: "top" },
      { prompt: "Blend c-a-t.", answer: "cat" },
      { prompt: "Blend m-a-n.", answer: "man" },
      { prompt: "Blend p-i-g.", answer: "pig" },
    ],
  },
  {
    slug: "addition-word-problems",
    title: "Free Word Problems Worksheet (K–3) | Squishee Academy",
    description: "Print a free word problem worksheet for kindergarten through grade 3. Add, subtract, multiply, and share stories with an answer key. No signup.",
    h1: "Addition word problems",
    game: "problems",
    levels: ["add", "sub", "mult", "div"],
    items: [
      { prompt: "Peach has 3 apples. Frog brings 2 more. How many apples?", answer: "5" },
      { prompt: "Peach has 4 apples. Frog brings 4 more. How many apples?", answer: "8" },
      { prompt: "Peach has 2 apples. Frog brings 5 more. How many apples?", answer: "7" },
      { prompt: "Bear has 8 fish and gives 3 to Panda. How many fish are left?", answer: "5" },
      { prompt: "Bear has 12 fish and gives 4 to Panda. How many fish are left?", answer: "8" },
      { prompt: "Panda has 3 bags with 4 stars in each bag. How many stars?", answer: "12" },
      { prompt: "Panda has 2 bags with 5 stars in each bag. How many stars?", answer: "10" },
      { prompt: "Fox has 12 cookies shared with 3 friends. How many cookies does each friend get?", answer: "4" },
      { prompt: "Fox has 10 cookies shared with 2 friends. How many cookies does each friend get?", answer: "5" },
      { prompt: "Peach has 6 apples. Frog brings 3 more. How many apples?", answer: "9" },
    ],
  },
  {
    slug: "missing-number-equations",
    title: "Free Missing Number Worksheet (K–4) | Squishee Academy",
    description: "Print a free missing-number worksheet for kindergarten through grade 4. Find the box in addition, subtraction, multiplication, and two-step equations. Answer key included. No signup.",
    h1: "Missing number equations",
    game: "variables",
    levels: ["addend", "either", "factor", "times", "steps"],
    items: [
      { prompt: "3 + __ = 7", answer: "4" },
      { prompt: "__ + 4 = 9", answer: "5" },
      { prompt: "8 − 3 = __", answer: "5" },
      { prompt: "9 − __ = 4", answer: "5" },
      { prompt: "3 × __ = 12", answer: "4" },
      { prompt: "__ × 5 = 20", answer: "4" },
      { prompt: "12 ÷ 3 = __", answer: "4" },
      { prompt: "3 × 4 + __ = 15", answer: "3" },
      { prompt: "2 × __ + 1 = 9", answer: "4" },
      { prompt: "4 × 3 − 2 = __", answer: "10" },
    ],
  },
  {
    slug: "counting-to-10",
    title: "Free Counting to 10 Worksheet (Pre-K) | Squishee Academy",
    description: "Print a free counting worksheet for ages 3–5. Count stars up to 10. Answer key included. No signup.",
    h1: "Counting to 10",
    game: "count",
    levels: ["objects"],
    items: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ prompt: `Count the stars: ${"★".repeat(n)}`, answer: String(n) })),
  },
  {
    slug: "colors-shapes-patterns",
    title: "Free Colors and Patterns Worksheet (Pre-K) | Squishee Academy",
    description: "Print a free colors, matching, and patterns worksheet for Pre-K. Answer key included. No signup.",
    h1: "Colors and patterns",
    game: "shapes",
    levels: ["color", "pattern"],
    items: [
      { prompt: "Which color is named red?", answer: "red" },
      { prompt: "Which color is named blue?", answer: "blue" },
      { prompt: "Which color is named yellow?", answer: "yellow" },
      { prompt: "Which color is named green?", answer: "green" },
      { prompt: "Red, blue, red, blue. What comes next?", answer: "red" },
      { prompt: "Which color is named red?", answer: "red" },
      { prompt: "Which color is named blue?", answer: "blue" },
      { prompt: "Red, blue, red, blue. What comes next?", answer: "red" },
      { prompt: "Which color is named yellow?", answer: "yellow" },
      { prompt: "Which color is named green?", answer: "green" },
    ],
  },
  {
    slug: "bigger-and-smaller",
    title: "Free Bigger and Smaller Worksheet (Pre-K and K) | Squishee Academy",
    description: "Print a free bigger-and-smaller worksheet for Pre-K and kindergarten. Bigger and smaller, then longer and shorter. Answer key included. No signup.",
    h1: "Bigger and smaller",
    game: "measure",
    levels: ["size", "compare"],
    items: [
      { prompt: "Which is bigger, a seed or a pumpkin?", answer: "pumpkin" },
      { prompt: "Which is longer, 2 units or 8 units?", answer: "8" },
      { prompt: "Which is shorter, 9 units or 3 units?", answer: "3" },
      { prompt: "Which is longer, 4 units or 7 units?", answer: "7" },
      { prompt: "Which is shorter, 6 units or 1 units?", answer: "1" },
      { prompt: "Which is bigger, a seed or a pumpkin?", answer: "pumpkin" },
      { prompt: "Which is longer, 5 units or 2 units?", answer: "5" },
      { prompt: "Which is shorter, 8 units or 4 units?", answer: "4" },
      { prompt: "Which is longer, 1 units or 6 units?", answer: "6" },
      { prompt: "Which is shorter, 7 units or 2 units?", answer: "2" },
    ],
  },
  {
    slug: "letter-names",
    title: "Free Letter Names Worksheet (Pre-K) | Squishee Academy",
    description: "Print a free letter-name worksheet for Pre-K. Answer key included. No signup.",
    h1: "Letter names",
    game: "phonics",
    levels: ["letters"],
    items: ["M", "S", "T", "B", "P", "A", "C", "D", "L", "R"].map((letter) => ({
      prompt: `Name the letter that looks like ${letter}.`,
      answer: letter,
    })),
  },
  {
    slug: "multi-digit-multiplication",
    title: "Free Multi-Digit Multiplication Worksheet (Grade 4) | Squishee Academy",
    description: "Print a free multi-digit multiplication worksheet for grade 4. Answer key included. No signup.",
    h1: "Multi-digit multiplication",
    game: "times",
    levels: ["multi"],
    items: [
      [12, 4],
      [23, 3],
      [18, 6],
      [35, 2],
      [14, 7],
      [26, 5],
      [15, 8],
      [21, 9],
      [16, 4],
      [32, 3],
    ].map(([a, b]) => ({ prompt: `${a} × ${b} =`, answer: String((a ?? 0) * (b ?? 0)) })),
  },
  {
    slug: "division-remainders",
    title: "Free Division with Remainders Worksheet (Grade 4) | Squishee Academy",
    description: "Print a free division-with-remainders worksheet for grade 4. Answer key included. No signup.",
    h1: "Division with remainders",
    game: "times",
    levels: ["divide"],
    items: [
      [23, 4],
      [17, 5],
      [29, 6],
      [31, 4],
      [20, 3],
      [25, 7],
      [19, 2],
      [34, 8],
      [22, 5],
      [27, 6],
    ].map(([a, b]) => {
      const q = Math.floor((a ?? 0) / (b ?? 1));
      const r = (a ?? 0) % (b ?? 1);
      return { prompt: `${a} ÷ ${b} =`, answer: `${q} remainder ${r}` };
    }),
  },
  {
    slug: "place-value-millions",
    title: "Free Place Value to 1,000,000 Worksheet (Grade 4) | Squishee Academy",
    description: "Print a free place-value worksheet for grade 4. Values through hundred thousands, with an answer key. No signup.",
    h1: "Place value to 1,000,000",
    game: "place",
    levels: ["big"],
    items: [
      { prompt: "What is the value of the 4 in 345678?", answer: "40000" },
      { prompt: "What is the value of the 3 in 345678?", answer: "300000" },
      { prompt: "What is the value of the 5 in 345678?", answer: "5000" },
      { prompt: "What is the value of the 6 in 345678?", answer: "600" },
      { prompt: "What is the value of the 2 in 128450?", answer: "20000" },
      { prompt: "What is the value of the 1 in 128450?", answer: "100000" },
      { prompt: "What is the value of the 8 in 128450?", answer: "8000" },
      { prompt: "What is the value of the 9 in 902100?", answer: "900000" },
      { prompt: "What is the value of the 7 in 67040?", answer: "7000" },
      { prompt: "What is the value of the 4 in 67040?", answer: "40" },
    ],
  },
  {
    slug: "fractions-decimals-grade-4",
    title: "Free Fractions and Decimals Worksheet (Grade 4) | Squishee Academy",
    description: "Print a free like-fractions and decimals worksheet for grade 4. Answer key included. No signup.",
    h1: "Like fractions and decimals",
    game: "fractions",
    levels: ["addLike", "decimals"],
    items: [
      { prompt: "2/8 + 3/8 =", answer: "5/8" },
      { prompt: "1/5 + 2/5 =", answer: "3/5" },
      { prompt: "3/10 + 4/10 =", answer: "7/10" },
      { prompt: "1/4 + 2/4 =", answer: "3/4" },
      { prompt: "5/12 + 4/12 =", answer: "9/12" },
      { prompt: "Write 25 hundredths as a decimal.", answer: "0.25" },
      { prompt: "Write 7 hundredths as a decimal.", answer: "0.07" },
      { prompt: "Write 40 hundredths as a decimal.", answer: "0.40" },
      { prompt: "Write 9 hundredths as a decimal.", answer: "0.09" },
      { prompt: "Write 18 hundredths as a decimal.", answer: "0.18" },
    ],
  },
  {
    slug: "area-perimeter-time-money",
    title: "Free Area, Time, and Money Worksheet (Grade 4) | Squishee Academy",
    description: "Print a free grade 4 worksheet for area, perimeter, elapsed time, and money. Answer key included. No signup.",
    h1: "Area, time, and money",
    game: "measure",
    levels: ["area", "perimeter"],
    items: [
      { prompt: "Area of a 6 by 4 rectangle =", answer: "24" },
      { prompt: "Area of a 8 by 3 rectangle =", answer: "24" },
      { prompt: "Perimeter of a 6 by 4 rectangle =", answer: "20" },
      { prompt: "Perimeter of a 5 by 2 rectangle =", answer: "14" },
      { prompt: "Area of a 7 by 5 rectangle =", answer: "35" },
      { prompt: "Perimeter of a 9 by 3 rectangle =", answer: "24" },
      { prompt: "A show starts at 2:15 and lasts 30 minutes. What time does it end?", answer: "2:45" },
      { prompt: "A show starts at 1:20 and lasts 45 minutes. What time does it end?", answer: "2:05" },
      { prompt: "A snack is $1.50 and a drink is $1.25. How much altogether?", answer: "$2.75" },
      { prompt: "A snack is $2.40 and a drink is $1.35. How much altogether?", answer: "$3.75" },
    ],
  },
  {
    slug: "data-and-graphs",
    title: "Free Data and Graphs Worksheet (Pre-K–4) | Squishee Academy",
    description:
      "Print a free data and graphs worksheet for Pre-K through grade 4. Sort and count, read a tally, compare picture and bar graphs, use a scale, and add fractions from a line plot. No signup.",
    h1: "Data and graphs",
    game: "graphs",
    levels: ["sort", "tally", "picture", "bar", "scale", "line"],
    items: [
      { prompt: "There are 2 apples and 1 banana. How many apples?", answer: "2" },
      { prompt: "There are 3 apples and 2 bananas. How many bananas?", answer: "2" },
      { prompt: "The tally is 2 apples, 3 bananas, and 1 carrot. How many in all?", answer: "6" },
      { prompt: "The tally is 4 apples, 1 banana, and 2 carrots. How many more apples than bananas?", answer: "3" },
      { prompt: "The picture graph shows 3 apples and 2 bananas. How many in all?", answer: "5" },
      { prompt: "The bar graph shows 4 apples and 1 banana. How many more apples than bananas?", answer: "3" },
      { prompt: "Each picture stands for 2. The graph shows 3 apple pictures. How many apples?", answer: "6" },
      { prompt: "Each picture stands for 5. The graph shows 2 banana pictures. How many bananas?", answer: "10" },
      { prompt: "Each picture stands for 2. Apples show 4 pictures and bananas show 1 picture. How many more apples than bananas?", answer: "6" },
      { prompt: "The line plot has 3 marks at 1/2. How many are 1/2?", answer: "3" },
      { prompt: "The longest ribbon is 3/4 and the shortest is 1/4. How much longer is the longest?", answer: "2/4" },
      { prompt: "The longest is 6/8 and the shortest is 2/8. What do they make together?", answer: "8/8" },
    ],
  },
  {
    slug: "sharing",
    title: "Free Fair Shares Worksheet (Pre-K–4) | Squishee Academy",
    description:
      "Print a free sharing and division worksheet for Pre-K through grade 4. Deal cookies onto plates, make equal groups, and find what is left over. No signup.",
    h1: "Fair shares",
    game: "share",
    levels: ["pairs", "fair", "groups", "left"],
    items: [
      { prompt: "Share 6 cookies onto 2 plates. How many on each plate?", answer: "3" },
      { prompt: "Share 8 cookies onto 4 plates. How many on each plate?", answer: "2" },
      { prompt: "Share 9 cookies onto 3 plates. How many on each plate?", answer: "3" },
      { prompt: "Share 4 cookies onto 2 plates. How many on each plate?", answer: "2" },
      { prompt: "Share 12 cookies into groups of 3. How many groups?", answer: "4" },
      { prompt: "Share 10 cookies into groups of 5. How many groups?", answer: "2" },
      { prompt: "Share 15 cookies into groups of 5. How many groups?", answer: "3" },
      { prompt: "Share 7 cookies onto 3 plates. How many are left over?", answer: "1" },
      { prompt: "Share 10 cookies onto 4 plates. How many are left over?", answer: "2" },
      { prompt: "Share 5 cookies onto 2 plates. How many are left over?", answer: "1" },
    ],
  },
  {
    slug: "grid-garden",
    title: "Free Grid Garden Worksheet (Grades 2–4) | Squishee Academy",
    description:
      "Print a free area and perimeter worksheet for grades 2–4. Count unit squares, find the distance around a figure, and solve for a missing side. No signup.",
    h1: "Grid garden",
    game: "grid",
    levels: ["tiles", "fence", "side"],
    items: [
      { prompt: "An L is 3 squares tall plus 1 more. How many squares?", answer: "4" },
      { prompt: "An L is 3 squares tall plus 2 more. How many squares?", answer: "5" },
      { prompt: "An L is 4 squares tall plus 1 more. How many squares?", answer: "5" },
      { prompt: "A figure of 4 squares has 3 shared sides. How many units around?", answer: "10" },
      { prompt: "A figure of 5 squares has 4 shared sides. How many units around?", answer: "12" },
      { prompt: "A figure of 3 squares has 2 shared sides. How many units around?", answer: "8" },
      { prompt: "A rectangle has area 12 and one side 3. What is the other side?", answer: "4" },
      { prompt: "A rectangle has area 20 and one side 4. What is the other side?", answer: "5" },
      { prompt: "A rectangle has perimeter 14 and one side 3. What is the other side?", answer: "4" },
      { prompt: "A rectangle has perimeter 18 and one side 4. What is the other side?", answer: "5" },
    ],
  },
  {
    slug: "number-patterns",
    title: "Free Number Patterns Worksheet (K–4) | Squishee Academy",
    description:
      "Print a free skip-counting worksheet for kindergarten through grade 4. Count by tens, fives, twos, and hundreds, then name the rule. No signup.",
    h1: "Number patterns",
    game: "patterns",
    levels: ["tens", "fives", "twos", "hundreds", "rule", "grow"],
    items: [
      { prompt: "10, 20, 30, __. What comes next?", answer: "40" },
      { prompt: "5, 10, 15, __. What comes next?", answer: "20" },
      { prompt: "2, 4, 6, __. What comes next?", answer: "8" },
      { prompt: "100, 200, 300, __. What comes next?", answer: "400" },
      { prompt: "6, 8, 10, __. What comes next?", answer: "12" },
      { prompt: "1, 4, 7, __. What comes next?", answer: "10" },
      { prompt: "4, 8, 12, 16. What is the rule?", answer: "add 4" },
      { prompt: "3, 6, 9, 12. What is the rule?", answer: "add 3" },
      { prompt: "10, 20, 30, 40. What is the rule?", answer: "add 10" },
      { prompt: "5, 10, 15, 20. What is the rule?", answer: "add 5" },
    ],
  },
  {
    slug: "compare-numbers",
    title: "Free Compare Numbers Worksheet (K–4) | Squishee Academy",
    description:
      "Print a free comparison worksheet for kindergarten through grade 4. Mark less than, equal to, or greater than. No signup.",
    h1: "Compare numbers",
    game: "signs",
    levels: ["to10", "tens", "hundreds", "big"],
    items: [
      { prompt: "Which is true: 3 is less than 8, 3 is greater than 8, or 3 is equal to 8?", answer: "3 is less than 8" },
      { prompt: "Which is true: 6 is equal to 6, 6 is less than 6, or 6 is greater than 6?", answer: "6 is equal to 6" },
      { prompt: "Which is true: 9 is greater than 4, 9 is less than 4, or 9 is equal to 4?", answer: "9 is greater than 4" },
      { prompt: "Which is true: 14 is less than 41, 14 is greater than 41, or 14 is equal to 41?", answer: "14 is less than 41" },
      { prompt: "Which is true: 70 is equal to 70, 70 is less than 70, or 70 is greater than 70?", answer: "70 is equal to 70" },
      { prompt: "Which is true: 58 is greater than 49, 58 is less than 49, or 58 is equal to 49?", answer: "58 is greater than 49" },
      { prompt: "Which is true: 305 is less than 350, 305 is greater than 350, or 305 is equal to 350?", answer: "305 is less than 350" },
      { prompt: "Which is true: 428 is equal to 428, 428 is less than 428, or 428 is greater than 428?", answer: "428 is equal to 428" },
      { prompt: "Which is true: 900 is greater than 890, 900 is less than 890, or 900 is equal to 890?", answer: "900 is greater than 890" },
      { prompt: "Which is true: 2406 is less than 2604, 2406 is greater than 2604, or 2406 is equal to 2604?", answer: "2406 is less than 2604" },
    ],
  },
  {
    slug: "ten-more",
    title: "Free Ten More Worksheet (Grades 1–4) | Squishee Academy",
    description:
      "Print a free worksheet for grades 1–4. Find 10 more, 10 less, 100 more, 100 less, and 1000 more. No signup.",
    h1: "Ten more",
    game: "jumps",
    levels: ["ten", "hundred", "thousand"],
    items: [
      { prompt: "What is 10 more than 24?", answer: "34" },
      { prompt: "What is 10 less than 51?", answer: "41" },
      { prompt: "What is 10 more than 70?", answer: "80" },
      { prompt: "What is 10 less than 16?", answer: "6" },
      { prompt: "What is 100 more than 240?", answer: "340" },
      { prompt: "What is 100 less than 800?", answer: "700" },
      { prompt: "What is 100 more than 90?", answer: "190" },
      { prompt: "What is 100 less than 105?", answer: "5" },
      { prompt: "What is 1000 more than 2300?", answer: "3300" },
      { prompt: "What is 1000 less than 4500?", answer: "3500" },
    ],
  },
  {
    slug: "number-line-fractions",
    title: "Free Number Line Fractions Worksheet (Grades 2–4) | Squishee Academy",
    description:
      "Print a free number-line fractions worksheet for grades 2–4. The middle ticks stay blank. Count the parts. No signup.",
    h1: "Number line fractions",
    game: "ticks",
    levels: ["fourths", "sixths", "eighths", "past"],
    items: [
      { prompt: "A number line from 0 to 1 is split into 2 equal parts. The dot is on mark 1. What fraction?", answer: "1/2" },
      { prompt: "A number line from 0 to 1 is split into 4 equal parts. The dot is on mark 1. What fraction?", answer: "1/4" },
      { prompt: "A number line from 0 to 1 is split into 4 equal parts. The dot is on mark 2. What fraction?", answer: "2/4" },
      { prompt: "A number line from 0 to 1 is split into 4 equal parts. The dot is on mark 3. What fraction?", answer: "3/4" },
      { prompt: "A number line from 0 to 1 is split into 3 equal parts. The dot is on mark 1. What fraction?", answer: "1/3" },
      { prompt: "A number line from 0 to 1 is split into 3 equal parts. The dot is on mark 2. What fraction?", answer: "2/3" },
      { prompt: "A number line from 0 to 1 is split into 6 equal parts. The dot is on mark 5. What fraction?", answer: "5/6" },
      { prompt: "A number line from 0 to 1 is split into 8 equal parts. The dot is on mark 3. What fraction?", answer: "3/8" },
      { prompt: "A number line from 0 to 1 is split into 8 equal parts. The dot is on mark 7. What fraction?", answer: "7/8" },
      { prompt: "A number line from 0 to 2 is split into 4 equal parts. The dot is on mark 3. What fraction?", answer: "3/2" },
    ],
  },
  {
    slug: "time-to-the-minute",
    title: "Free Time to the Minute Worksheet (Grade 3) | Squishee Academy",
    description:
      "Print a free time-to-the-minute worksheet for grade 3. Count the minutes past the hour. No signup.",
    h1: "Time to the minute",
    game: "minute",
    levels: ["early", "half", "all"],
    items: [
      { prompt: "What time is it?", answer: "2:07", clock: { hours: 2, minutes: 7 } },
      { prompt: "What time is it?", answer: "4:13", clock: { hours: 4, minutes: 13 } },
      { prompt: "What time is it?", answer: "6:22", clock: { hours: 6, minutes: 22 } },
      { prompt: "What time is it?", answer: "8:41", clock: { hours: 8, minutes: 41 } },
      { prompt: "What time is it?", answer: "1:09", clock: { hours: 1, minutes: 9 } },
      { prompt: "What time is it?", answer: "3:28", clock: { hours: 3, minutes: 28 } },
      { prompt: "What time is it?", answer: "5:46", clock: { hours: 5, minutes: 46 } },
      { prompt: "What time is it?", answer: "7:53", clock: { hours: 7, minutes: 53 } },
      { prompt: "What time is it?", answer: "9:18", clock: { hours: 9, minutes: 18 } },
      { prompt: "What time is it?", answer: "11:37", clock: { hours: 11, minutes: 37 } },
    ],
  },
];

export function sheetBySlug(slug: string): StaticSheet | undefined {
  return WORKSHEETS.find((sheet) => sheet.slug === slug);
}
