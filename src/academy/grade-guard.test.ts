import { describe, expect, it } from "vitest";
import { installChinese, installFrench, installPortuguese, setLocale, type Locale } from "./i18n";
import { BOSS_FR, FR, PERSONA_FALLBACK_FR, PERSONA_FR, TRAIT_FR } from "./i18n-fr";
import { BOSS_PT, PERSONA_FALLBACK_PT, PERSONA_PT, PT, TRAIT_PT } from "./i18n-pt";
import { BOSS_ZH, PERSONA_FALLBACK_ZH, PERSONA_ZH, TRAIT_ZH, ZH } from "./i18n-zh";

installPortuguese({ PT, PERSONA_PT, PERSONA_FALLBACK_PT, BOSS_PT, TRAIT_PT });
installFrench({ FR, PERSONA_FR, PERSONA_FALLBACK_FR, BOSS_FR, TRAIT_FR });
installChinese({ ZH, PERSONA_ZH, PERSONA_FALLBACK_ZH, BOSS_ZH, TRAIT_ZH });
import { rngFromSeed } from "@/lib/rng";
import { openingIndex, startLadder, stepLadder } from "./adapt";
import { GAMES } from "./games/registry";
import { pileCents } from "./games/money-model";
import { sightWords, type SightList } from "./games/sight-data";
import { spellWords, type SpellLevel } from "./games/spell-data";
import { shareAnswer } from "./games/share-data";
import { signTruth, trueSignCount } from "./games/signs-data";
import { TIME_MINUTES, type TimeLevel } from "./games/time";
import { TIMES_SPEC, type TimesLevel } from "./games/times";
import { FRACTION_DENOMINATORS, GRADE_BANDS, bandFor, levelAllowed, playWindow, tierWindow } from "./grade-map";
import { advanceJourney, bossReady, normalizeJourney } from "./journey";
import { makeBossRound, makeQuestion } from "./games/round";
import { SUMMIT_SKILLS } from "./games/summit-data";
import { KEYSTONE_SKILLS } from "./games/keystone-data";
import { hasHandsCard, makeHandsTask, type HandsTask } from "./hands-build";
import { makeClockTask, makePayTask } from "./hands";
import { autoSpeakGrade, type Grade } from "./model";
import { nextPlacement } from "./placement";
import { blankChild } from "./storage";
import { formatClockTime } from "@/lib/clock";
import { WORKSHEETS } from "./seo/catalog";
import { contentGrades, gradeSpan, sheetRangeLabel } from "./grade-range";
import type { Board } from "./games/boards";
import type { ChoiceQ } from "./games/types";
import { graphAnswer } from "./games/graph-data";
import { variableAnswer } from "./games/variables";
import { BIG_MULTI_MAX, DECIMAL_OPS_MAX, LONG_DIV_RANGE, hundredthsText } from "./games/grade5-ops";
import { boardVolume } from "./games/cubes-data";
import { BALANCE_RANGE, equationHolds } from "./games/balance-data";
import { PLANE_MAX, TWO_RULES_RANGE, pairText, parsePair, planeAnswer, twoRuleTerms, twoRulesAnswer } from "./games/grade5-pairs";

const GRADES: Grade[] = ["PK", "K", "1", "2", "3", "4", "5", "6"];
const SAMPLES = 200;
const FIVES_ONLY = [5, 10, 20, 25, 35, 40, 50, 55];

function gcdOf(a: number, b: number): number {
  return b === 0 ? a : gcdOf(b, a % b);
}

function skillLevel(question: ChoiceQ): string {
  const cut = question.skill.lastIndexOf(":");
  return cut < 0 ? question.skill : question.skill.slice(cut + 1);
}

function assertScene(grade: Grade, board: Board, question: ChoiceQ): void {
  switch (board.game) {
    case "count": {
      if (board.mode === "objects") expect(Number(question.answer)).toBeLessThanOrEqual(10);
      if (board.mode === "to20") expect(Number(question.answer)).toBeGreaterThanOrEqual(8);
      if (board.mode === "compare") expect(board.groups.every((n) => n >= 1 && n <= 6)).toBe(true);
      if (board.mode === "subitize") expect(Number(question.answer)).toBeLessThanOrEqual(6);
      if (board.mode === "build") expect(Number(question.answer)).toBeLessThanOrEqual(10);
      if (grade === "K") expect(["round100", "equivalent"]).not.toContain(board.mode);
      break;
    }
    case "place": {
      if (board.mode === "blocks" || board.mode === "build") {
        expect(board.n).toBeGreaterThanOrEqual(10);
        expect(board.n).toBeLessThanOrEqual(99);
      }
      if (board.mode === "expanded") {
        const sum = question.answer.split(" + ").reduce((total, part) => total + Number(part), 0);
        expect(sum).toBe(board.n);
      }
      if (board.mode === "compare") {
        expect(question.choices).toContain(String(board.left));
        expect(question.choices).toContain(String(board.right));
      }
      if (board.mode === "round10" || board.mode === "round100") {
        const place = board.mode === "round10" ? 10 : 100;
        expect(question.answer).toBe(String(Math.floor(board.n / place + 0.5) * place));
      }
      if (board.mode === "big") {
        expect(board.n).toBeGreaterThanOrEqual(1000);
        expect(board.n).toBeLessThanOrEqual(999999);
        expect(question.answer).toBe(String(board.digit * board.place));
      }
      if (board.mode === "thousandths") {
        expect(["5", "6"]).toContain(grade);
        const numbers = question.choices.filter((choice) => /^\d+\.\d+$/.test(choice));
        if (board.ask === "greatest") {
          const values = question.choices.map(Number);
          const wanted = question.factKey?.includes(":max:") ? Math.max(...values) : Math.min(...values);
          expect(Number(question.answer)).toBe(wanted);
        } else {
          expect(question.choices).toHaveLength(4);
          expect(numbers.length).toBeGreaterThanOrEqual(3);
          const digits = (board.text.split(".")[1] ?? "").length;
          expect(digits).toBe(3);
          expect(Number(board.text.split(".")[0])).toBeLessThanOrEqual(9);
        }
      }
      if (board.mode === "roundBig") {
        expect(question.answer).toBe(String(Math.floor(board.n / board.place + 0.5) * board.place));
      }
      if (grade === "1" || grade === "2") {
        expect(board.mode).not.toBe("round10");
        expect(board.mode).not.toBe("round100");
      }
      break;
    }
    case "shapes":
      if (board.mode === "sides") expect(Number(question.answer)).toBeGreaterThanOrEqual(3);
      if (board.mode === "position") expect(["above", "below", "beside", "behind"]).toContain(question.answer);
      if (board.mode === "rows") {
        expect(board.rows * board.cols).toBe(Number(question.answer));
        expect(board.rows).toBeLessThanOrEqual(3);
        expect(board.cols).toBeLessThanOrEqual(4);
        expect(Number(question.answer)).toBeLessThanOrEqual(12);
      }
      if (board.mode === "cover") {
        expect(board.rows * board.cols).toBe(Number(question.answer));
        expect(Math.max(board.rows, board.cols)).toBeGreaterThanOrEqual(4);
        expect(Number(question.answer)).toBeLessThanOrEqual(25);
      }
      if (board.mode === "share") {
        expect([2, 3, 4]).toContain(board.den);
        expect(question.answer).toBe(`1/${board.den}`);
      }
      if (board.mode === "faces" && board.kind === "net") expect(question.answer).toBe("6");
      if (board.mode === "faces" && board.kind === "name") expect(question.answer).toBe("cube");
      if (board.mode === "fold") expect(board.mirror).toBe(true);
      if (grade === "PK") expect(["color", "match", "pattern", "flat"]).toContain(board.mode);
      if (grade === "K") expect(["pattern", "flat", "solid", "position", "sort"]).toContain(board.mode);
      if (grade === "1") expect(["sort", "traits", "compose", "sides"]).toContain(board.mode);
      if (grade === "2") expect(["sides", "faces", "rows", "symmetry"]).toContain(board.mode);
      if (grade === "3") expect(["symmetry", "quads", "share", "parts", "cover"]).toContain(board.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["cover", "fold", "angles"]).toContain(board.mode);
      break;
    case "fractions": {
      if (board.mode === "decimals") {
        expect(board.tenths).toBeGreaterThanOrEqual(0);
        expect(board.tenths).toBeLessThanOrEqual(9);
        expect(board.hundredths).toBeGreaterThanOrEqual(0);
        expect(board.hundredths).toBeLessThanOrEqual(9);
        break;
      }
      if (board.mode === "addUnlike") {
        expect(["5", "6"]).toContain(grade);
        expect(board.den).not.toBe(board.den2);
        expect(board.common).toBeLessThanOrEqual(12);
        expect(board.common % board.den).toBe(0);
        expect(board.common % board.den2).toBe(0);
        expect(board.num).toBeLessThan(board.den);
        expect(board.num2).toBeLessThan(board.den2);
        expect(gcdOf(board.num, board.den)).toBe(1);
        expect(gcdOf(board.num2, board.den2)).toBe(1);
        const top = board.op === "+" ? board.num * (board.common / board.den) + board.num2 * (board.common / board.den2) : board.num * (board.common / board.den) - board.num2 * (board.common / board.den2);
        expect(top).toBeGreaterThan(0);
        expect(top).toBeLessThanOrEqual(board.common);
        const [n, d] = question.answer.split("/").map(Number);
        expect((n ?? 0) * board.common).toBe(top * (d ?? 1));
        expect(gcdOf(n ?? 0, d ?? 1)).toBe(1);
        break;
      }
      if (board.mode === "fracTimes") {
        expect(["5", "6"]).toContain(grade);
        expect(board.den).toBeLessThanOrEqual(6);
        if (board.whole > 0) {
          expect(board.whole % board.den).toBe(0);
          expect(board.whole).toBeLessThanOrEqual(24);
          expect(Number(question.answer)).toBe((board.num * board.whole) / board.den);
        } else {
          expect(board.den * board.den2).toBeLessThanOrEqual(24);
          const [n, d] = question.answer.split("/").map(Number);
          expect((n ?? 0) * board.den * board.den2).toBe((d ?? 1) * board.num * board.num2);
          expect(gcdOf(n ?? 0, d ?? 1)).toBe(1);
        }
        for (const choice of question.choices) {
          if (choice !== question.answer && choice.includes("/")) {
            const [n, d] = choice.split("/").map(Number);
            expect((n ?? 0) * (board.whole > 0 ? 1 : board.den * board.den2)).not.toBe(0);
            if (board.whole === 0) expect((n ?? 0) * board.den * board.den2).not.toBe((d ?? 1) * board.num * board.num2);
          }
        }
        break;
      }
      if (board.mode === "fracDiv") {
        expect(["5", "6"]).toContain(grade);
        expect(grade).toBe("6");
        expect((board.num / board.den) / (board.num2 / board.den2)).toBeCloseTo(Number(question.answer), 9);
        expect(Number(question.answer)).toBeGreaterThan(0);
        expect(Number.isInteger(Number(question.answer))).toBe(true);
        expect(question.choices.every((choice) => Number(choice) > 0)).toBe(true);
        break;
      }
      if (board.mode === "addLike") {
        expect([2, 3, 4, 5, 6, 8, 10, 12]).toContain(board.den);
        const result = board.op === "+" ? board.num + board.num2 : board.num - board.num2;
        expect(result).toBeGreaterThan(0);
        expect(result).toBeLessThanOrEqual(board.den);
        break;
      }
      const dens = board.mode === "compare" || board.mode === "equivalent" ? [board.den, board.den2] : [board.den];
      for (const den of dens) expect(FRACTION_DENOMINATORS).toContain(den);
      if (board.mode === "equivalent") expect(board.num * board.den2).toBe(board.num2 * board.den);
      const choiceDens = question.choices.flatMap((choice) => [...choice.matchAll(/\/(\d+)/g)].map((match) => Number(match[1])));
      for (const den of choiceDens) expect(FRACTION_DENOMINATORS).toContain(den);
      if (grade === "1") {
        expect(board.mode).toBe("parts");
        for (const den of dens) expect([2, 4]).toContain(den);
        for (const den of choiceDens) expect([2, 4]).toContain(den);
      }
      if (grade === "2") {
        expect(board.mode).not.toBe("equivalent");
        for (const den of dens) expect([2, 3, 4]).toContain(den);
        for (const den of choiceDens) expect([2, 3, 4]).toContain(den);
      }
      break;
    }
    case "measure":
      if (board.mode === "ruler") expect(board.inches).toBeLessThanOrEqual(12);
      if (board.mode === "compare") expect(new Set(board.items.map((item) => item.value)).size).toBe(board.items.length);
      if (grade === "K") expect(board.mode === "compare" || board.mode === "size").toBe(true);
      if (grade === "PK") expect(board.mode).toBe("size");
      if (grade === "1") expect(board.mode).not.toBe("ruler");
      break;
    case "phonics":
      if (board.mode === "cvc") expect(question.answer).toMatch(/^[a-z]{3}$/);
      if (board.mode === "rhyme") expect(question.answer.endsWith(board.family)).toBe(true);
      if (grade === "PK" || grade === "K" || grade === "1") {
        expect(question.visual.kind).toBe("scene");
        if (board.mode === "letters") {
          expect(question.answer).toMatch(/^[A-Z]$/);
        } else {
          expect(board.mode === "sounds" || board.mode === "begin").toBe(true);
          if (question.visual.kind === "scene") {
            expect(question.visual.pictures?.[question.answer]).toBeTruthy();
            expect(question.visual.labels[question.answer]).toBe("");
          }
        }
      }
      break;
    case "problems":
      if (board.mode === "add") expect(board.a + board.b).toBeLessThanOrEqual(10);
      if (board.mode === "sub") expect(board.b).toBeLessThanOrEqual(board.a);
      if (board.mode === "mult") expect(board.a * board.b).toBeLessThanOrEqual(25);
      if (board.mode === "div") expect(board.a % board.b).toBe(0);
      if (grade === "K" || grade === "1") {
        expect(board.mode === "add" || board.mode === "sub").toBe(true);
        expect(board.emoji.length).toBeGreaterThan(0);
      }
      // Rounding and estimation stories (3.NBT.A.1, 3.OA.D.8) start in grade 3.
      if (grade === "PK" || grade === "K" || grade === "1" || grade === "2") expect(board.mode).not.toBe("estimate");
      if (grade === "3") expect(["div", "picture", "mult", "estimate"]).toContain(board.mode);
      break;
    case "variables": {
      if (board.mode === "exprEval" || board.mode === "exponents") {
        expect(grade).toBe("6");
        expect(board.expr).toBeTruthy();
        expect(question.choices).toHaveLength(4);
        expect(question.choices).toContain(question.answer);
        const blob = `${question.title} ${question.hint} ${question.answer} ${question.choices.join(" ")}`;
        expect(blob).not.toMatch(/(?<![0-9./xnyXNY ])-\d/);
        break;
      }
      if (board.mode === "orderOps") {
        expect(["5", "6"]).toContain(grade);
        expect(board.expr).toBeTruthy();
        const clean = (board.expr ?? "").replace(/[\u2066\u2069]/g, "");
        expect(clean.match(/[+−×]/g)?.length ?? 0).toBeLessThanOrEqual(3);
        expect(clean).not.toMatch(/[a-z]/i);
        for (const n of clean.match(/\d+/g) ?? []) expect(Number(n)).toBeLessThanOrEqual(100);
        expect(board.c).toBeGreaterThan(0);
        expect(board.c).toBeLessThanOrEqual(100);
        break;
      }
      expect(question.answer).toBe(String(variableAnswer(board)));
      if (board.mode === "addend") {
        expect(board.op).toBe("+");
        expect(board.a).toBeGreaterThanOrEqual(1);
        expect(board.b).toBeGreaterThanOrEqual(1);
        expect(board.a + board.b).toBeLessThanOrEqual(10);
        expect(board.box === "left" || board.box === "right").toBe(true);
      }
      if (board.mode === "either" && board.op === "+") {
        expect(board.a).toBeGreaterThanOrEqual(1);
        expect(board.b).toBeGreaterThanOrEqual(1);
        expect(board.a + board.b).toBeLessThanOrEqual(20);
      }
      if (board.mode === "either" && board.op === "-") {
        expect(board.a).toBeLessThanOrEqual(20);
        expect(board.b).toBeGreaterThanOrEqual(1);
        expect(board.b).toBeLessThan(board.a);
      }
      if (board.mode === "factor") {
        expect(board.op).toBe("×");
        expect(board.a).toBeGreaterThanOrEqual(1);
        expect(board.b).toBeGreaterThanOrEqual(1);
        expect(board.a).toBeLessThanOrEqual(5);
        expect(board.b).toBeLessThanOrEqual(5);
        expect(board.box === "left" || board.box === "right").toBe(true);
      }
      if (board.mode === "times") {
        expect(board.b).toBeGreaterThanOrEqual(1);
        expect(board.b).toBeLessThanOrEqual(10);
        if (board.op === "×") expect(board.a).toBeLessThanOrEqual(10);
        if (board.op === "÷") {
          expect(board.a % board.b).toBe(0);
          expect(board.a / board.b).toBeLessThanOrEqual(10);
          expect(board.a).toBeLessThanOrEqual(100);
        }
      }
      if (board.mode === "steps") {
        expect(board.op).toBe("×");
        expect(board.c).toBeGreaterThanOrEqual(1);
        const product = board.a * board.b;
        const total = board.extraOp === "+" ? product + board.c : product - board.c;
        expect(total).toBeGreaterThanOrEqual(1);
        expect(total).toBeLessThanOrEqual(30);
      }
      if (grade === "K" || grade === "1") expect(board.mode).toBe("addend");
      if (grade === "2") expect(["addend", "either", "factor"]).toContain(board.mode);
      if (grade === "3") expect(["either", "factor", "times"]).toContain(board.mode);
      break;
    }
    case "graphs": {
      expect(question.answer).toBe(graphAnswer(board));
      if (board.mode === "sort") {
        expect(board.items).toHaveLength(2);
        expect(board.scale).toBe(1);
        expect(["count", "most"]).toContain(board.ask);
        for (const item of board.items) {
          expect(item.value).toBeGreaterThanOrEqual(1);
          expect(item.value).toBeLessThanOrEqual(3);
        }
      }
      if (board.mode === "tally") {
        expect(board.items).toHaveLength(3);
        expect(board.scale).toBe(1);
        expect(["count", "total", "diff", "less"]).toContain(board.ask);
      }
      if (board.mode === "picture" || board.mode === "bar") {
        expect(board.scale).toBe(1);
        expect(["join", "apart", "diff"]).toContain(board.ask);
        expect(board.items).toHaveLength(board.mode === "bar" ? 4 : 3);
      }
      if (board.mode === "scale") {
        expect([2, 5]).toContain(board.scale);
        expect(["count", "diff", "less", "two"]).toContain(board.ask);
        for (const item of board.items) expect(item.value % board.scale).toBe(0);
      }
      if (board.mode === "line") {
        expect([2, 4, 8]).toContain(board.den);
        expect(board.marks).toHaveLength(5);
        for (const mark of board.marks) {
          expect(mark).toBeGreaterThanOrEqual(1);
          expect(mark).toBeLessThanOrEqual(board.den);
        }
        expect(["marks", "span", "sum"]).toContain(board.ask);
      }
      if (grade === "PK" || grade === "K") expect(board.mode).toBe("sort");
      if (grade === "1") expect(["sort", "tally"]).toContain(board.mode);
      if (grade === "2") expect(["tally", "picture", "bar"]).toContain(board.mode);
      if (grade === "3") expect(["bar", "scale"]).toContain(board.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["scale", "line"]).toContain(board.mode);
      break;
    }
    case "share": {
      if (board.mode === "longDiv") {
        expect(["5", "6"]).toContain(grade);
        assertLongDiv(board, question);
        break;
      }
      expect(Number(question.answer)).toBe(shareAnswer(board));
      expect(board.total).toBe(board.plates * board.each + board.leftover);
      expect(board.each).toBeGreaterThanOrEqual(1);
      expect(board.plates).toBeGreaterThanOrEqual(2);
      if (board.mode === "pairs") {
        expect(board.plates).toBe(2);
        expect([2, 4, 6]).toContain(board.total);
        expect(board.leftover).toBe(0);
      }
      if (board.mode === "fair" || board.mode === "facts") expect(board.leftover).toBe(0);
      if (board.mode === "left") {
        expect(board.leftover).toBeGreaterThanOrEqual(1);
        expect(board.leftover).toBeLessThan(board.plates);
      }
      if (board.mode === "groups") expect([2, 5, 10]).toContain(board.each);
      if (grade === "PK" || grade === "K" || grade === "1") expect(board.mode).toBe("pairs");
      if (grade === "2") expect(["pairs", "fair"]).toContain(board.mode);
      if (grade === "3") expect(["fair", "groups", "facts"]).toContain(board.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["groups", "facts", "left"]).toContain(board.mode);
      expect(board.total).toBeLessThanOrEqual(board.mode === "groups" ? 20 : 18);
      break;
    }
    case "grid": {
      if (board.mode === "coords") {
        expect(["5", "6"]).toContain(grade);
        assertPlane(board, question);
        break;
      }
      if (board.mode === "tiles" || board.mode === "fence") {
        expect(board.cells.length).toBeGreaterThanOrEqual(3);
        expect(board.cells.length).toBeLessThanOrEqual(6);
        expect(board.cells.length).not.toBe(board.rows * board.cols);
        if (board.mode === "tiles") expect(Number(question.answer)).toBe(board.cells.length);
        if (board.mode === "fence") expect(Number(question.answer)).toBe(board.edges);
      }
      if (board.mode === "side") {
        expect(board.missing).toBeGreaterThanOrEqual(2);
        expect(board.known).toBeGreaterThanOrEqual(2);
        expect(Number(question.answer)).toBe(board.missing);
        const total = board.useArea ? board.known * board.missing : 2 * (board.known + board.missing);
        expect(question.title).toContain(String(total));
      }
      if (grade === "2") expect(board.mode).toBe("tiles");
      if (grade === "3") expect(["tiles", "fence"]).toContain(board.mode);
      if (grade === "4") expect(["tiles", "fence", "side"]).toContain(board.mode);
      if (grade === "5" || grade === "6") expect(["fence", "side"]).toContain(board.mode);
      break;
    }
    case "patterns": {
      if (board.mode === "gcfLcm") {
        expect(grade).toBe("6");
        expect(board.factor).toBeDefined();
        const fact = board.factor!;
        expect(fact.a).toBeGreaterThan(0);
        expect(fact.b).toBeGreaterThan(0);
        expect(Number(question.answer)).toBeGreaterThan(0);
        break;
      }
      if (board.mode === "twoRules") {
        expect(["5", "6"]).toContain(grade);
        assertTwoRules(board, question);
        break;
      }
      expect(board.step).toBeGreaterThan(0);
      if (board.mode === "grow") {
        expect(board.terms).toHaveLength(4);
        expect(Number(question.answer) || question.answer).toBeTruthy();
        expect(board.answer).toBe(board.step);
      } else {
        expect(board.terms).toHaveLength(3);
        expect(question.answer).toBe(String(board.answer));
        expect(board.answer).toBe((board.terms[2] ?? 0) + board.step);
      }
      if (board.mode === "tens") expect(board.step).toBe(10);
      if (board.mode === "fives") expect(board.step).toBe(5);
      if (board.mode === "twos") expect(board.step).toBe(2);
      if (board.mode === "hundreds") expect(board.step).toBe(100);
      if (grade === "K" || grade === "1") expect(board.mode).toBe("tens");
      if (grade === "2") expect(["tens", "fives", "twos", "hundreds"]).toContain(board.mode);
      if (grade === "3") expect(["hundreds", "rule"]).toContain(board.mode);
      if (grade === "4") expect(["rule", "grow"]).toContain(board.mode);
      if (grade === "5") expect(["grow"]).toContain(board.mode);
      expect(board.answer).toBeLessThanOrEqual(1000);
      break;
    }
    case "signs": {
      expect(board.left).toBeGreaterThanOrEqual(board.mode === "big" ? 1000 : 1);
      expect(signTruth(board.left, board.right)).toBe(board.mark);
      expect(question.answer).toBe(`${board.left} ${board.mark} ${board.right}`);
      expect(trueSignCount(board.left, board.right, question.choices)).toBe(1);
      if (board.mode === "to10") {
        expect(board.left).toBeLessThanOrEqual(10);
        expect(board.right).toBeLessThanOrEqual(10);
      }
      if (board.mode === "tens") {
        expect(board.left).toBeGreaterThanOrEqual(10);
        expect(board.right).toBeGreaterThanOrEqual(10);
        expect(board.left).toBeLessThan(100);
        expect(board.right).toBeLessThan(100);
      }
      if (board.mode === "hundreds") {
        expect(board.left).toBeGreaterThanOrEqual(100);
        expect(board.right).toBeGreaterThanOrEqual(100);
        expect(board.left).toBeLessThan(1000);
        expect(board.right).toBeLessThan(1000);
      }
      if (board.mode === "big") {
        expect(board.left).toBeLessThanOrEqual(9999);
        expect(board.right).toBeLessThanOrEqual(9999);
      }
      if (grade === "K") expect(board.mode).toBe("to10");
      if (grade === "1") expect(["to10", "tens"]).toContain(board.mode);
      if (grade === "2" || grade === "3") expect(["tens", "hundreds"]).toContain(board.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["hundreds", "big"]).toContain(board.mode);
      break;
    }
    case "jumps": {
      expect(board.answer).toBe(board.dir === "more" ? board.start + board.step : board.start - board.step);
      expect(board.answer % 10).toBe(board.start % 10);
      expect(board.answer).toBeGreaterThanOrEqual(0);
      expect(board.answer).toBeLessThanOrEqual(9999);
      if (board.mode === "ten") {
        expect(board.step).toBe(10);
        expect(board.start).toBeGreaterThanOrEqual(10);
        expect(board.start).toBeLessThan(100);
        expect(board.answer).toBeLessThanOrEqual(100);
      }
      if (board.mode === "hundred") {
        expect(board.step).toBe(100);
        expect(board.answer).toBeLessThanOrEqual(1000);
      }
      if (board.mode === "thousand") {
        expect(board.step).toBe(1000);
        expect(board.start).toBeGreaterThanOrEqual(1000);
      }
      if (grade === "1") expect(board.mode).toBe("ten");
      if (grade === "2") expect(["ten", "hundred"]).toContain(board.mode);
      if (grade === "3") expect(["ten", "hundred"]).toContain(board.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["hundred", "thousand"]).toContain(board.mode);
      break;
    }
    case "ticks": {
      expect(board.den).toBeGreaterThan(0);
      expect(board.num).toBeGreaterThan(0);
      expect(question.answer).toBe(`${board.num}/${board.den}`);
      expect(board.num).toBeLessThan(board.den * board.whole);
      if (board.mode === "fourths") {
        expect(board.whole).toBe(1);
        expect([2, 4]).toContain(board.den);
        expect(board.num).toBeLessThan(board.den);
      }
      if (board.mode === "sixths") {
        expect(board.whole).toBe(1);
        expect([3, 6]).toContain(board.den);
        expect(board.num).toBeLessThan(board.den);
      }
      if (board.mode === "eighths") {
        expect(board.whole).toBe(1);
        expect(board.den).toBe(8);
        expect(board.num).toBeLessThan(board.den);
      }
      if (board.mode === "past") {
        expect(board.whole).toBe(2);
        expect(board.num).toBeGreaterThanOrEqual(board.den);
      }
      if (grade === "2") expect(board.mode).toBe("fourths");
      if (grade === "3") expect(["fourths", "sixths", "eighths"]).toContain(board.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["eighths", "past"]).toContain(board.mode);
      break;
    }
    case "minute": {
      expect(board.hours).toBeGreaterThanOrEqual(1);
      expect(board.hours).toBeLessThanOrEqual(12);
      expect(board.minutes).toBeGreaterThanOrEqual(1);
      expect(board.minutes).toBeLessThanOrEqual(59);
      expect(board.minutes % 5).not.toBe(0);
      expect(question.answer).toBe(formatClockTime(board.hours, board.minutes));
      if (board.mode === "early") expect(board.minutes).toBeLessThanOrEqual(12);
      if (board.mode === "half") {
        expect(board.minutes).toBeGreaterThanOrEqual(13);
        expect(board.minutes).toBeLessThanOrEqual(29);
      }
      if (grade === "3") expect(["early", "half", "all"]).toContain(board.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["half", "all"]).toContain(board.mode);
      break;
    }
    case "times": {
      // Grade 5 multi-digit multiply (5.NBT.B.5): 2- or 3-digit times 2-digit.
      expect(["5", "6"]).toContain(grade);
      expect(board.mode).toBe("bigMulti");
      expect(board.a).toBeGreaterThanOrEqual(11);
      expect(board.a).toBeLessThanOrEqual(BIG_MULTI_MAX.a);
      expect(board.b).toBeGreaterThanOrEqual(11);
      expect(board.b).toBeLessThanOrEqual(BIG_MULTI_MAX.b);
      expect(board.a * board.b).toBeLessThanOrEqual(BIG_MULTI_MAX.product);
      expect(question.answer).toBe(String(board.a * board.b));
      for (const choice of question.choices) expect(Number(choice)).toBeGreaterThan(0);
      break;
    }
    case "add": {
      // Grade 5 decimal operations (5.NBT.B.7): to hundredths, values under 100.
      expect(["5", "6"]).toContain(grade);
      expect(board.mode).toBe("decimalOps");
      for (const n of [board.left, board.right, board.result]) {
        expect(Number.isInteger(n)).toBe(true);
        expect(n).toBeGreaterThan(0);
        expect(n).toBeLessThanOrEqual(DECIMAL_OPS_MAX);
      }
      if (board.op === "+") expect(board.left + board.right).toBe(board.result);
      if (board.op === "-") expect(board.left - board.right).toBe(board.result);
      if (board.op === "×") expect(board.left * board.right).toBe(board.result * 100);
      if (board.op === "÷") expect(board.result * board.right).toBe(board.left * 100);
      expect(question.answer).toBe(hundredthsText(board.result));
      for (const choice of question.choices) {
        expect(choice).toMatch(/^\d+(\.\d{1,2})?$/);
        expect(Math.round(Number(choice) * 100)).toBeLessThan(100_000);
      }
      break;
    }
    case "cubes": {
      // Volume (5.MD.C) is grade 5 only. Whole unit cubes, never a decimal or fraction edge.
      expect(["5", "6"]).toContain(grade);
      expect(Number(question.answer)).toBe(boardVolume(board));
      for (const n of [board.box.l, board.box.w, board.box.h]) expect(Number.isInteger(n) && n >= 1).toBe(true);
      break;
    }
    case "balance": {
      // One-step equations (6.EE.B) are grade 6 only. Whole numbers, never a negative.
      expect(grade).toBe("6");
      expect(["addsub", "times", "divide", "mix"]).toContain(board.mode);
      expect(["add", "sub", "times", "divide"]).toContain(board.op);
      expect(equationHolds(board)).toBe(true);
      expect(question.answer).toBe(String(board.x));
      for (const n of [board.x, board.p, board.q]) {
        expect(Number.isInteger(n) && n >= 1).toBe(true);
      }
      if (board.op === "add" || board.op === "sub") {
        expect(board.q).toBeLessThanOrEqual(BALANCE_RANGE.addsub.firm.qMax + BALANCE_RANGE.addsub.firm.pMax);
      }
      if (board.op === "times") expect(board.p * board.x).toBe(board.q);
      if (board.op === "divide") expect(board.x).toBe(board.p * board.q);
      if (board.op === "sub") expect(board.x).toBeGreaterThan(board.p);
      for (const choice of question.choices) {
        expect(choice).toMatch(/^[1-9]\d*$/);
        expect(Number(choice)).toBeGreaterThan(0);
      }
      expect(`${question.title} ${question.hint} ${question.choices.join(" ")}`).not.toMatch(/−\d|(?<![0-9./x ])-\d/);
      break;
    }
    default: {
      const neverBoard: never = board;
      throw new Error(String(neverBoard));
    }
  }
}

function assertTwoRules(board: Extract<Board, { game: "patterns" }>, question: ChoiceQ): void {
  // Grade 5 two rules (5.OA.B.3): both patterns from 0, B a whole multiple of A, terms inside 0–60.
  const two = board.two!;
  expect(two).toBeDefined();
  expect(two.count).toBe(TWO_RULES_RANGE.count);
  expect(two.ruleA).toBeGreaterThanOrEqual(1);
  expect(two.ruleB).toBeLessThanOrEqual(TWO_RULES_RANGE.ruleMax);
  const k = two.ruleB / two.ruleA;
  expect(Number.isInteger(k)).toBe(true);
  expect(k).toBeGreaterThanOrEqual(TWO_RULES_RANGE.timesMin);
  expect(k).toBeLessThanOrEqual(TWO_RULES_RANGE.timesMax);
  const { a, b } = twoRuleTerms(two);
  expect(a[0]).toBe(0);
  expect(b[0]).toBe(0);
  for (const n of [...a, ...b]) {
    expect(n).toBeGreaterThanOrEqual(0);
    expect(n).toBeLessThanOrEqual(TWO_RULES_RANGE.termMax);
  }
  expect(question.answer).toBe(twoRulesAnswer(two));
  for (const choice of question.choices) {
    if (two.ask === "missing") expect(choice).toMatch(/^\d+$/);
    if (two.ask === "relation") expect(choice).toMatch(/^[×+] \d+$/);
    if (two.ask === "pair") expect(parsePair(choice)).not.toBeNull();
  }
  // No negatives and no letters-as-variables before grade 6.
  expect(question.choices.join(" ")).not.toMatch(/-\d|−/);
}

function assertPlane(board: Extract<Board, { game: "grid" }>, question: ChoiceQ): void {
  // Grade 5 coordinate plane (5.G.A): quadrant I only, whole numbers 0–10.
  const plane = board.plane!;
  expect(plane).toBeDefined();
  const inside = (p: { x: number; y: number }) => {
    expect(Number.isInteger(p.x) && Number.isInteger(p.y)).toBe(true);
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.x).toBeLessThanOrEqual(PLANE_MAX);
    expect(p.y).toBeLessThanOrEqual(PLANE_MAX);
  };
  inside(plane.target);
  for (const p of plane.points) inside(p);
  expect(question.answer).toBe(planeAnswer(plane));
  if (plane.ask === "find") {
    expect(question.choices).toEqual(["A", "B", "C", "D"]);
    expect(new Set(plane.points.map((p) => `${p.x},${p.y}`)).size).toBe(4);
  } else {
    expect(question.answer).toBe(pairText(plane.target.x, plane.target.y));
    for (const choice of question.choices) {
      const p = parsePair(choice);
      expect(p, choice).not.toBeNull();
      inside(p!);
    }
  }
}

function assertLongDiv(board: Extract<Board, { game: "share" }>, question: ChoiceQ): void {
  // Grade 5 division (5.NBT.B.6): up to four-digit dividends, two-digit divisors.
  expect(board.plates).toBeGreaterThanOrEqual(LONG_DIV_RANGE.divisorMin);
  expect(board.plates).toBeLessThanOrEqual(LONG_DIV_RANGE.divisorMax);
  expect(board.total).toBeLessThanOrEqual(LONG_DIV_RANGE.dividendMax);
  expect(board.total).toBe(board.plates * board.each + board.leftover);
  expect(board.leftover).toBeGreaterThanOrEqual(0);
  expect(board.leftover).toBeLessThan(board.plates);
  expect(board.each).toBeGreaterThanOrEqual(LONG_DIV_RANGE.quotientMin);
  expect(board.each).toBeLessThanOrEqual(LONG_DIV_RANGE.quotientMax);
  expect(question.answer).toBe(board.leftover === 0 ? String(board.each) : `${board.each} remainder ${board.leftover}`);
  // A card with a remainder offers remainder answers only, and a card without one offers whole numbers only.
  for (const choice of question.choices) expect(/remainder/.test(choice)).toBe(board.leftover > 0);
}

function assertHandsGrade(grade: Grade, level: string, task: HandsTask): void {
  expect(task.speech.length).toBeGreaterThan(0);
  expect(task.speech).not.toMatch(/[×÷¢]/);
  switch (task.kind) {
    case "clock":
      if (task.skill.startsWith("minute:")) {
        expect(task.snap).toBe(1);
        expect(task.hours).toBeGreaterThanOrEqual(1);
        expect(task.hours).toBeLessThanOrEqual(12);
        expect(task.minutes).toBeGreaterThanOrEqual(1);
        expect(task.minutes).toBeLessThanOrEqual(59);
        expect(task.minutes % 5).not.toBe(0);
        const mode = task.skill.slice("minute:".length);
        if (mode === "early") expect(task.minutes).toBeLessThanOrEqual(12);
        if (mode === "half") {
          expect(task.minutes).toBeGreaterThanOrEqual(13);
          expect(task.minutes).toBeLessThanOrEqual(29);
        }
        if (grade === "3") expect(["early", "half", "all"]).toContain(mode);
        if ((grade === "4" || grade === "5" || grade === "6")) expect(["half", "all"]).toContain(mode);
      }
      break;
    case "pay":
      break;
    case "array":
      expect(task.rows * task.cols).toBeLessThanOrEqual(level === "count" ? 20 : 100);
      if (grade !== "3" && grade !== "4" && grade !== "5" && grade !== "6") {
        expect([6, 7, 8, 9]).not.toContain(task.rows);
        expect([6, 7, 8, 9]).not.toContain(task.cols);
      }
      break;
    case "frame": {
      const max = level === "within5" ? 5 : level === "within10" ? 10 : level === "within20" ? 20 : 99;
      expect(task.target).toBe(task.op === "+" ? task.start + task.change : task.start - task.change);
      expect(task.target).toBeGreaterThanOrEqual(0);
      expect(task.target).toBeLessThanOrEqual(max);
      expect(task.change).toBeGreaterThanOrEqual(1);
      if (grade === "K" || grade === "1") expect(level).not.toBe("within100");
      if (task.model === "blocks") expect(task.start).toBeGreaterThanOrEqual(10);
      break;
    }
    case "count":
      if (task.mode === "pile") expect(task.target).toBeLessThanOrEqual(level === "subitize" ? 6 : 10);
      if (task.mode === "teen") {
        expect(task.target).toBeGreaterThanOrEqual(11);
        expect(task.target).toBeLessThanOrEqual(20);
      }
      if (grade === "K" || grade === "1") expect(task.mode).not.toBe("ten");
      break;
    case "blocks":
      expect(task.hundreds).toBeGreaterThanOrEqual(0);
      expect(task.tens).toBeGreaterThanOrEqual(0);
      expect(task.ones).toBeGreaterThanOrEqual(0);
      if (grade === "1" || grade === "2") expect(task.hundreds).toBe(0);
      if (level === "round100") {
        expect(task.hundreds).toBeGreaterThanOrEqual(1);
        expect(task.tens).toBe(0);
        expect(task.ones).toBe(0);
      }
      break;
    case "shade":
      expect(FRACTION_DENOMINATORS).toContain(task.den);
      expect(task.num).toBeGreaterThanOrEqual(1);
      expect(task.num).toBeLessThanOrEqual(task.den);
      if (grade === "1") expect([2, 4]).toContain(task.den);
      if (grade === "2") expect([2, 3, 4]).toContain(task.den);
      expect(task.speech).not.toContain("/");
      break;
    case "letters":
      expect(task.word.length).toBeGreaterThanOrEqual(3);
      expect(task.word.length).toBeLessThanOrEqual(6);
      if (grade === "K" || grade === "1") expect(task.showSentence).toBe(false);
      break;
    case "sight":
      expect(task.choices).toContain(task.word);
      if (grade === "K" || grade === "1") expect(task.mode).toBe("picture");
      break;
    case "phonics":
      if (grade === "K" || grade === "1") {
        expect(task.mode).toBe("letter");
        const word = task.factKey.split(":")[1] ?? "";
        if (word.length > 2) expect(task.speech.toLowerCase().includes(word.toLowerCase())).toBe(false);
      }
      if (grade === "2") expect(task.mode).not.toBe("end");
      break;
    case "measure":
      if (grade === "K" || grade === "PK") expect(task.mode).toBe("compare");
      if (grade === "1") expect(task.mode).not.toBe("ruler");
      if (task.mode === "ruler") expect(task.speech).not.toMatch(/\d/);
      break;
    case "shapes":
      if (task.mode === "join") {
        expect(task.pieces?.slice().sort().join("+")).toBe(task.answer);
      } else {
        expect(task.options).toContain(task.answer);
      }
      if (task.mode === "grid") {
        expect(Number(task.answer)).toBe((task.rows ?? 0) * (task.cols ?? 0));
        if (level === "rows") expect(Number(task.answer)).toBeLessThanOrEqual(12);
        if (level === "cover") expect(Number(task.answer)).toBeLessThanOrEqual(25);
      }
      if (grade === "K" || grade === "PK") expect(task.mode).not.toBe("parts");
      if (grade === "K") expect(task.mode === "name" || task.mode === "place").toBe(true);
      if (grade === "2" && task.mode === "grid") expect(Number(task.answer)).toBeLessThanOrEqual(12);
      break;
    case "story":
      if (grade === "K") expect(task.mode).toBe("join");
      if (grade === "K" || grade === "1") expect(["join", "take"]).toContain(task.mode);
      if (grade !== "3") expect(task.mode).not.toBe("share");
      if (task.mode === "join") expect(task.a + task.b).toBeLessThanOrEqual(10);
      break;
    case "blank":
      expect(task.tiles).toContain(task.answer);
      expect(new Set(task.tiles).size).toBe(task.tiles.length);
      if (task.mode === "addend") {
        expect(task.op).toBe("+");
        expect(task.a + task.b).toBeLessThanOrEqual(10);
        expect(task.box === "left" || task.box === "right").toBe(true);
      }
      if (task.mode === "factor") {
        expect(task.op).toBe("×");
        expect(task.a).toBeLessThanOrEqual(5);
        expect(task.b).toBeLessThanOrEqual(5);
        expect(task.box === "left" || task.box === "right").toBe(true);
      }
      if (grade === "PK" || grade === "K" || grade === "1") expect(task.mode).toBe("addend");
      break;
    case "trace":
      expect(task.glyph.length).toBe(1);
      if (task.form === "numeral") {
        expect(level).toBe("objects");
        expect(Number(task.glyph)).toBeGreaterThanOrEqual(0);
        expect(Number(task.glyph)).toBeLessThanOrEqual(9);
      } else {
        expect(["letters", "sounds", "begin"]).toContain(level);
        expect(task.glyph).toMatch(/^[A-Za-z]$/);
      }
      break;
    case "graphs": {
      if (grade === "PK" || grade === "K") {
        expect(task.mode).toBe("sort");
        expect(task.cats).toHaveLength(2);
      }
      if (grade === "1") expect(["sort", "tally"]).toContain(task.mode);
      if (task.mode === "scale") expect([2, 5]).toContain(task.scale);
      if (task.mode === "line") expect([2, 4, 8]).toContain(task.den);
      const icons =
        task.mode === "line"
          ? task.stacks.reduce((sum, count) => sum + count, 0)
          : task.cats.reduce((sum, cat) => sum + cat.icons, 0);
      expect(icons).toBeGreaterThan(0);
      expect(icons).toBeLessThanOrEqual(grade === "PK" || grade === "K" ? 6 : 8);
      break;
    }
    case "share":
      expect(task.total).toBe(task.plates * task.each + task.leftover);
      expect(task.total).toBeLessThanOrEqual(task.mode === "groups" ? 20 : 18);
      if (grade === "PK" || grade === "K" || grade === "1") expect(task.mode).toBe("pairs");
      if (grade === "2") expect(["pairs", "fair"]).toContain(task.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["groups", "facts", "left"]).toContain(task.mode);
      break;
    case "grid":
      if (task.mode !== "side") {
        expect(task.cells.length).toBeGreaterThanOrEqual(3);
        expect(task.cells.length).toBeLessThanOrEqual(6);
      }
      if (grade === "2") expect(task.mode).toBe("tiles");
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["tiles", "fence", "side"]).toContain(task.mode);
      break;
    case "pattern":
      expect(task.answer).toBeLessThanOrEqual(1000);
      if (grade === "K" || grade === "1") expect(task.mode).toBe("tens");
      if (grade === "2") expect(["tens", "fives", "twos", "hundreds"]).toContain(task.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["rule", "grow"]).toContain(task.mode);
      break;
    case "signs":
      expect(signTruth(task.left, task.right)).toBe(task.mark);
      if (grade === "K") expect(task.mode).toBe("to10");
      if (grade === "1") expect(["to10", "tens"]).toContain(task.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["hundreds", "big"]).toContain(task.mode);
      break;
    case "jumps":
      expect(task.answer).toBe(task.dir === "more" ? task.start + task.step : task.start - task.step);
      expect(task.answer % 10).toBe(task.start % 10);
      if (grade === "1") expect(task.mode).toBe("ten");
      if (grade === "2" || grade === "3") expect(["ten", "hundred"]).toContain(task.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["hundred", "thousand"]).toContain(task.mode);
      break;
    case "ticks":
      expect(task.speech).toBe(`${task.num}/${task.den}`);
      expect(task.num).toBeGreaterThan(0);
      expect(task.num).toBeLessThan(task.den * task.whole);
      if (grade === "2") expect(task.mode).toBe("fourths");
      if (grade === "3") expect(["fourths", "sixths", "eighths"]).toContain(task.mode);
      if ((grade === "4" || grade === "5" || grade === "6")) expect(["eighths", "past"]).toContain(task.mode);
      break;
    default: {
      const neverTask: never = task;
      throw new Error(String(neverTask));
    }
  }
}

function assertQuestion(grade: Grade, level: string, question: ChoiceQ): void {
  expect(skillLevel(question)).toBe(level);
  const visual = question.visual;
  switch (visual.kind) {
    case "add": {
      const max =
        level === "within5" ? 5 : level === "within10" ? 10 : level === "within20" ? 20 : level === "within1000" ? 1000 : level === "thousands" ? 9999 : 100;
      expect(visual.pink).toBeGreaterThanOrEqual(0);
      expect(visual.teal).toBeGreaterThanOrEqual(0);
      if (visual.op === "+") {
        expect(visual.pink + visual.teal).toBeLessThanOrEqual(max);
      } else {
        expect(visual.pink + visual.teal).toBeLessThanOrEqual(max);
        expect(visual.pink).toBeGreaterThanOrEqual(0);
      }
      if (level === "tens") {
        expect(visual.pink + visual.teal).toBeGreaterThanOrEqual(10);
        if (visual.op === "+") {
          expect(visual.pink < 10 || visual.teal < 10 || visual.pink % 10 === 0 || visual.teal % 10 === 0).toBe(true);
        } else {
          expect(visual.teal < 10 || visual.teal % 10 === 0).toBe(true);
        }
      }
      if (grade === "K" || grade === "1") expect(level).not.toBe("within100");
      break;
    }
    case "times": {
      if (visual.ask === "factor") {
        expect(visual.a % Number(question.answer)).toBe(0);
      } else if (visual.ask === "multiple") {
        expect(Number(question.answer) % visual.a).toBe(0);
      } else if (visual.ask === "divide") {
        const remainder = visual.remainder ?? 0;
        expect(question.answer).toBe(`${visual.hidden} remainder ${remainder}`);
        expect(visual.a).toBe(visual.b * visual.hidden + remainder);
      } else if (level === "multi") {
        expect(visual.a * visual.b).toBe(Number(question.answer));
        expect(visual.a).toBeGreaterThanOrEqual(12);
        expect(visual.b).toBeGreaterThanOrEqual(2);
      } else {
        expect(visual.a * visual.b).toBe(Number(question.answer));
        expect(visual.a * visual.b).toBeLessThanOrEqual(level === "multi" ? 25 * 19 : 100);
        const spec = TIMES_SPEC[level as TimesLevel];
        expect(spec.factors.includes(visual.a) || spec.factors.includes(visual.b)).toBe(true);
        expect(visual.b).toBeLessThanOrEqual(spec.max);
      }
      if (level === "count") expect(visual.a * visual.b).toBeLessThanOrEqual(20);
      if (grade !== "3" && grade !== "4" && grade !== "5" && grade !== "6") {
        expect([6, 7, 8, 9]).not.toContain(visual.a);
        expect([6, 7, 8, 9]).not.toContain(visual.b);
      }
      if (grade === "K" || grade === "PK") throw new Error("this grade is not served multiplication");
      break;
    }
    case "time": {
      expect(visual.hours).toBeGreaterThanOrEqual(1);
      expect(visual.hours).toBeLessThanOrEqual(12);
      expect(TIME_MINUTES[level as TimeLevel]).toContain(visual.minutes);
      expect(visual.minutes % 5).toBe(0);
      if (grade === "K") expect(visual.minutes).toBe(0);
      if (grade === "1") expect(FIVES_ONLY).not.toContain(visual.minutes);
      break;
    }
    case "money": {
      expect(visual.coins.dollar).toBeGreaterThanOrEqual(0);
      if (grade === "K") expect(visual.mode).toBe("name");
      if (grade === "1") expect(["name", "count", "make"]).toContain(visual.mode);
      if (grade === "K" || grade === "1") {
        expect(visual.mode).not.toBe("change");
        expect(visual.mode).not.toBe("dollars");
        expect(visual.coins.dollar).toBe(0);
      }
      if (visual.mode === "name") {
        const shown = (["penny", "nickel", "dime", "quarter", "dollar"] as const).filter((kind) => visual.coins[kind] > 0);
        expect(shown).toEqual([shown[0]]);
        expect(visual.coins.dollar).toBe(0);
      }
      if (visual.mode === "count") {
        expect(pileCents(visual.coins)).toBeGreaterThan(0);
        expect(pileCents(visual.coins)).toBeLessThanOrEqual(50);
        expect(visual.coins.quarter).toBeLessThanOrEqual(1);
        expect(visual.coins.dollar).toBe(0);
      }
      if (visual.mode === "change") {
        const paid = pileCents(visual.coins);
        expect(paid).toBeLessThanOrEqual(100);
        expect(visual.priceCents ?? 0).toBeGreaterThan(0);
        expect(visual.priceCents ?? 0).toBeLessThan(paid);
      }
      if (visual.mode === "dollars") {
        expect(visual.coins.dollar).toBeGreaterThan(0);
        expect(visual.coins.dollar).toBeLessThanOrEqual(2);
        expect(pileCents(visual.coins)).toBeLessThanOrEqual(300);
      }
      if (visual.mode === "spend") {
        expect(visual.priceCents ?? 0).toBeGreaterThan(0);
        expect(question.answer.startsWith("$")).toBe(true);
      }
      break;
    }
    case "sight": {
      const list = sightWords(level as SightList);
      expect(list.some((word) => word.word === visual.word)).toBe(true);
      if (grade === "K" || grade === "1") {
        expect(visual.mode).not.toBe("fill");
        expect(question.answer).toBe(visual.word);
        if (visual.mode === "match") expect(visual.pictures?.[question.answer]).toBeTruthy();
      }
      break;
    }
    case "spell": {
      const list = spellWords(level as SpellLevel);
      expect(list.some((word) => word.word === visual.word)).toBe(true);
      expect(question.answer).toBe(visual.word);
      if (level === "patterns" || level === "grade4") expect(visual.showSentence).toBe(true);
      else expect(visual.showSentence).toBe(false);
      if (grade === "K" || grade === "1") expect(visual.showSentence).toBe(false);
      break;
    }
    case "scene": {
      expect(visual.board.game).toBe(question.game);
      expect(visual.board.mode).toBe(level);
      for (const choice of question.choices) expect(choice.startsWith("no ")).toBe(false);
      assertScene(grade, visual.board, question);
      break;
    }
    default: {
      const neverVisual: never = visual;
      throw new Error(`Unhandled question kind: ${String(neverVisual)}`);
    }
  }
}

describe("grade bands", () => {
  it("maps every registered game and keeps the start inside that game", () => {
    for (const game of GAMES) {
      const bands = GRADE_BANDS[game.id];
      expect(bands).toBeTruthy();
      for (const grade of GRADES) {
        const row = bands?.[grade];
        expect(row?.standards.length).toBeGreaterThan(0);
        expect(game.isLevel(row?.start)).toBe(true);
        expect(game.defaultLevel(grade)).toBe(row?.start);
        for (const level of row?.levels ?? []) expect(game.isLevel(level)).toBe(true);
        const allowed = playWindow(game.levels.map((level) => level.id), game.id, grade, false);
        if (row?.offer === "later") expect(allowed.ids).toEqual([]);
        else expect(allowed.ids).toContain(row?.start);
      }
    }
    expect(FRACTION_DENOMINATORS).toEqual([2, 3, 4, 6, 8]);
  });

  it("lets adaptive play drift one level and stops there unless challenge ahead is on", () => {
    const add = GAMES.find((game) => game.id === "add");
    expect(add).toBeTruthy();
    const ids = add!.levels.map((level) => level.id);
    const band = playWindow(ids, "add", "K", false);
    expect(band.ids).toEqual(["within5", "within10", "within20"]);
    expect(playWindow(ids, "add", "K", true).ids.at(-1)).toBe("decimalOps");
    let ladder = startLadder(openingIndex(ids.indexOf(band.start), 0, false, { min: band.min, max: band.max }));
    for (let i = 0; i < 12; i++) {
      ladder = stepLadder(ladder, ids.length, true, { min: band.min, max: band.max });
      expect(ladder.index).toBeGreaterThanOrEqual(band.min);
      expect(ladder.index).toBeLessThanOrEqual(band.max);
    }
    expect(ids[ladder.index]).not.toBe("within100");
    expect(ids[ladder.index]).not.toBe("tens");
  });

  it("does not place a kindergartner into times tables", () => {
    const child = blankChild({ name: "Ada", grade: "K" });
    expect(nextPlacement(child).game).not.toBe("times");
    expect(child.journey.areaId).not.toBe("times");
  });

  it("keeps 200 questions inside each grade", () => {
    const locales: Locale[] = ["en", "es", "pt", "fr", "zh"];
    try {
    for (const locale of locales) {
      setLocale(locale);
    for (const game of GAMES) {
      for (const grade of GRADES) {
        const allowed = playWindow(game.levels.map((level) => level.id), game.id, grade, false);
        if (allowed.offer === "later") {
          expect(allowed.ids).toEqual([]);
          continue;
        }
        for (let i = 0; i < SAMPLES; i++) {
          const level = allowed.ids[i % allowed.ids.length]!;
          const question = game.makeQuestion(rngFromSeed(`${game.id}-${grade}-${level}-${i}`), level);
          // Mixed bosses keep each card's own game and level.
          if (game.mixed) expect(game.id === "summit" ? SUMMIT_SKILLS : KEYSTONE_SKILLS).toContain(question.skill);
          else expect(question.game).toBe(game.id);
          expect(question.choices).toHaveLength(4);
          expect(question.choices).toContain(question.answer);
          assertQuestion(grade, game.mixed ? question.skill.split(":")[1]! : level, question);
          if (game.id === "time") {
            const clock = makeClockTask(level, rngFromSeed(`clock-${grade}-${level}-${i}`));
            expect(TIME_MINUTES[level as TimeLevel]).toContain(clock.minutes);
            if (grade === "K") expect(clock.minutes).toBe(0);
            if (grade === "1") expect(FIVES_ONLY).not.toContain(clock.minutes);
          }
          if (game.id === "money") {
            const pay = makePayTask(level, rngFromSeed(`pay-${grade}-${level}-${i}`));
            expect(pay.cents).toBeGreaterThan(0);
            expect(pay.cents).toBeLessThanOrEqual((grade === "4" || grade === "5" || grade === "6") ? 400 : grade === "3" || grade === "2" ? 200 : 75);
            if (level === "name") expect(pay.bank).toHaveLength(1);
            if (grade === "K" || grade === "1") expect(pay.cents).toBeLessThanOrEqual(75);
          }
          if (!hasHandsCard(game.id, level)) continue;
          const hands = makeHandsTask(game.id, level, rngFromSeed(`hands-${game.id}-${grade}-${level}-${i}`));
          expect(hands.skill).toBe(`${game.id}:${level}`);
          assertHandsGrade(grade, level, hands);
        }
      }
    }
    }
    } finally {
      setLocale("en");
    }
  }, 120_000);
});

describe("shapes symmetry stays at grade 4", () => {
  it("never serves estimate stories (3.NBT.A.1, 3.OA.D.8) below grade 3", () => {
    const game = GAMES.find((item) => item.id === "problems");
    if (!game) throw new Error("problems");
    const ids = game.levels.map((level) => level.id);
    for (const grade of ["PK", "K", "1", "2"] as const) {
      expect(playWindow(ids, "problems", grade, false).ids).not.toContain("estimate");
    }
    expect(playWindow(ids, "problems", "3", false).ids).toContain("estimate");
    expect(playWindow(ids, "problems", "3", false).ids).not.toContain("steps");
    expect(playWindow(ids, "problems", "4", false).ids).toContain("estimate");
  });

  it("never serves counting lines of symmetry (4.G.A.3) below grade 4", () => {
    const shapes = GAMES.find((game) => game.id === "shapes")!;
    const ids = shapes.levels.map((row) => row.id);
    for (const grade of ["PK", "K", "1", "2", "3"] as const) {
      expect(playWindow(ids, "shapes", grade, false).ids).not.toContain("symmetry");
      expect(playWindow(ids, "shapes", grade, false).ids).not.toContain("fold");
    }
    expect(playWindow(ids, "shapes", "3", false).ids).toContain("quads");
    expect(playWindow(ids, "shapes", "2", false).ids).toContain("rows");
  });
});

describe("grade 5 slice 1", () => {
  const NEW_LEVELS: [string, string][] = [
    ["place", "thousandths"],
    ["fractions", "fracTimes"],
    ["variables", "orderOps"],
  ];
  const BELOW_FIVE: Grade[] = ["PK", "K", "1", "2", "3", "4"];

  it("opens each new level only to grade 5, or to challenge ahead", () => {
    for (const [gameId, levelId] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      const ids = game.levels.map((row) => row.id);
      // Slice 2 puts unlike-denominator fractions first in grade 5 fractions.
      const opener = gameId === "fractions" ? "addUnlike" : levelId;
      expect(game.defaultLevel("5")).toBe(opener);
      expect(playWindow(ids, gameId, "5", false).ids).toContain(levelId);
      expect(playWindow(ids, gameId, "5", false).start).toBe(opener);
      for (const grade of BELOW_FIVE) {
        expect(playWindow(ids, gameId, grade, false).ids, `${gameId} grade ${grade}`).not.toContain(levelId);
      }
      expect(playWindow(ids, gameId, "4", true).ids).toContain(levelId);
    }
  });

  it("ties each new level to a grade 5 standard and grade 5 only", () => {
    expect(GRADE_BANDS.place?.["5"].standards).toEqual(["5.NBT.A.3", "5.NBT.A.4"]);
    expect(GRADE_BANDS.fractions?.["5"].standards).toEqual(["5.NF.A.1", "5.NF.B.4"]);
    expect(GRADE_BANDS.variables?.["5"].standards).toEqual(["5.OA.A.1", "5.OA.A.2"]);
    for (const grade of BELOW_FIVE) {
      for (const row of Object.values(GRADE_BANDS)) {
        expect(row[grade].standards.some((code) => code.startsWith("5."))).toBe(false);
      }
    }
  });

  it("never serves a new level to another grade in 400 draws", () => {
    for (const [gameId, levelId] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      const ids = game.levels.map((row) => row.id);
      for (const grade of BELOW_FIVE) {
        const window = playWindow(ids, gameId, grade, false);
        for (let i = 0; i < 400 && window.ids.length > 0; i += 1) {
          const level = window.ids[i % window.ids.length]!;
          const question = game.makeQuestion(rngFromSeed(`g5-leak-${gameId}-${grade}-${i}`), level);
          expect(question.skill).not.toBe(`${gameId}:${levelId}`);
        }
      }
    }
  });

  it("keeps grade 5 questions on the grade 5 map", () => {
    for (const [gameId, levelId] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      for (let i = 0; i < 400; i += 1) {
        const question = game.makeQuestion(rngFromSeed(`g5-${gameId}-${i}`), levelId);
        expect(question.skill).toBe(`${gameId}:${levelId}`);
        expect(question.choices).toHaveLength(4);
        expect(new Set(question.choices).size).toBe(4);
        expect(question.choices).toContain(question.answer);
        assertQuestion("5", levelId, question);
      }
    }
  });

  it("keeps grade 4 and lower questions free of grade 5 content when the window drifts", () => {
    const place = GAMES.find((item) => item.id === "place")!;
    const ids = place.levels.map((row) => row.id);
    expect(playWindow(ids, "place", "4", false).ids.at(-1)).toBe("roundBig");
    const fractions = GAMES.find((item) => item.id === "fractions")!;
    expect(playWindow(fractions.levels.map((row) => row.id), "fractions", "4", false).ids.at(-1)).toBe("decimals");
    const variables = GAMES.find((item) => item.id === "variables")!;
    expect(playWindow(variables.levels.map((row) => row.id), "variables", "4", false).ids.at(-1)).toBe("steps");
  });
});

describe("grade 5 slice 2: add and subtract unlike fractions", () => {
  const BELOW_FIVE: Grade[] = ["PK", "K", "1", "2", "3", "4"];
  const fractions = GAMES.find((item) => item.id === "fractions")!;
  const ids = fractions.levels.map((row) => row.id);

  it("opens addUnlike only to grade 5, or to challenge ahead from grade 4", () => {
    expect(fractions.defaultLevel("5")).toBe("addUnlike");
    expect(playWindow(ids, "fractions", "5", false).start).toBe("addUnlike");
    expect(playWindow(ids, "fractions", "5", false).ids).toEqual(expect.arrayContaining(["addUnlike", "fracTimes"]));
    expect(ids.indexOf("addUnlike")).toBe(ids.indexOf("fracTimes") - 1);
    for (const grade of BELOW_FIVE) {
      expect(playWindow(ids, "fractions", grade, false).ids, `grade ${grade}`).not.toContain("addUnlike");
    }
    expect(playWindow(ids, "fractions", "4", true).ids).toContain("addUnlike");
  });

  it("ties addUnlike to 5.NF.A.1", () => {
    expect(GRADE_BANDS.fractions?.["5"].standards).toContain("5.NF.A.1");
  });

  it("serves 600 in-range addUnlike questions with one right, simplified answer", () => {
    for (let i = 0; i < 600; i += 1) {
      const question = fractions.makeQuestion(rngFromSeed(`g5s2-${i}`), "addUnlike");
      expect(question.skill).toBe("fractions:addUnlike");
      expect(question.choices).toHaveLength(4);
      expect(new Set(question.choices).size).toBe(4);
      expect(question.choices).toContain(question.answer);
      assertQuestion("5", "addUnlike", question);
    }
  });

  it("never serves addUnlike to grades below 5 in 400 draws", () => {
    for (const grade of BELOW_FIVE) {
      const window = playWindow(ids, "fractions", grade, false);
      for (let i = 0; i < 400 && window.ids.length > 0; i += 1) {
        const level = window.ids[i % window.ids.length]!;
        expect(fractions.makeQuestion(rngFromSeed(`g5s2-leak-${grade}-${i}`), level).skill).not.toBe("fractions:addUnlike");
      }
    }
  });
});

describe("grade 5 slice 3: multi-digit multiply, 2-digit division, decimal operations (5.NBT.B)", () => {
  const NEW_LEVELS: [string, string, string, string][] = [
    // game, new level, grade 4 top level, standard
    ["times", "bigMulti", "divide", "5.NBT.B.5"],
    ["share", "longDiv", "left", "5.NBT.B.6"],
    ["add", "decimalOps", "thousands", "5.NBT.B.7"],
  ];
  const BELOW_FIVE: Grade[] = ["PK", "K", "1", "2", "3", "4"];

  it("slots each new level last in its game and opens it first for grade 5", () => {
    for (const [gameId, levelId, top] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      const ids = game.levels.map((row) => row.id);
      expect(ids.at(-1), gameId).toBe(levelId);
      expect(ids.indexOf(top), gameId).toBe(ids.length - 2);
      expect(game.isLevel(levelId)).toBe(true);
      expect(game.defaultLevel("5")).toBe(levelId);
      const window = playWindow(ids, gameId, "5", false);
      expect(window.start).toBe(levelId);
      expect(window.ids).toEqual([top, levelId]);
    }
  });

  it("never opens a new level below grade 5 unless challenge ahead is on", () => {
    for (const [gameId, levelId, top] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      const ids = game.levels.map((row) => row.id);
      for (const grade of BELOW_FIVE) {
        expect(playWindow(ids, gameId, grade, false).ids, `${gameId} grade ${grade}`).not.toContain(levelId);
        expect(levelAllowed(ids, gameId, grade, levelId, false, "easy"), `${gameId} grade ${grade} easy`).toBe(false);
        expect(levelAllowed(ids, gameId, grade, levelId, false, "medium"), `${gameId} grade ${grade} medium`).toBe(false);
      }
      // Grade 4 is capped at its own top level, so adaptive drift stops there.
      expect(playWindow(ids, gameId, "4", false).ids.at(-1)).toBe(top);
      expect(playWindow(ids, gameId, "4", true).ids).toContain(levelId);
    }
  });

  it("ties each new level to its 5.NBT.B standard, and grade 5 only", () => {
    for (const [gameId, , , code] of NEW_LEVELS) {
      expect(GRADE_BANDS[gameId]?.["5"].standards).toEqual([code]);
      for (const grade of BELOW_FIVE) expect(GRADE_BANDS[gameId]?.[grade].standards.some((item) => item.startsWith("5."))).toBe(false);
    }
  });

  it("serves 600 in-range cards per new level with four distinct tiles and one right answer, in every locale", () => {
    const locales: Locale[] = ["en", "es", "pt", "fr", "zh", "hi", "ar"];
    try {
      for (const locale of locales) {
        setLocale(locale);
        for (const [gameId, levelId] of NEW_LEVELS) {
          const game = GAMES.find((item) => item.id === gameId)!;
          for (let i = 0; i < (locale === "en" ? 600 : 80); i += 1) {
            const question = game.makeQuestion(rngFromSeed(`g5s3-${locale}-${gameId}-${i}`), levelId);
            expect(question.skill).toBe(`${gameId}:${levelId}`);
            expect(question.choices).toHaveLength(4);
            expect(new Set(question.choices).size).toBe(4);
            expect(question.choices.filter((choice) => choice === question.answer)).toHaveLength(1);
            expect(question.choices.some((choice) => /^no \d/.test(choice))).toBe(false);
            expect(question.title.length).toBeGreaterThan(0);
            assertQuestion("5", levelId, question);
          }
        }
      }
    } finally {
      setLocale("en");
    }
  });

  it("never serves new content to grades below 5 in 400 draws", () => {
    for (const [gameId, levelId] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      const ids = game.levels.map((row) => row.id);
      for (const grade of BELOW_FIVE) {
        const window = playWindow(ids, gameId, grade, false);
        for (let i = 0; i < 400 && window.ids.length > 0; i += 1) {
          const level = window.ids[i % window.ids.length]!;
          expect(game.makeQuestion(rngFromSeed(`g5s3-leak-${gameId}-${grade}-${i}`), level).skill).not.toBe(`${gameId}:${levelId}`);
        }
      }
    }
  });

  it("has no hands-on build card for the new levels and no grade 5 boss", () => {
    for (const [gameId, levelId] of NEW_LEVELS) expect(hasHandsCard(gameId, levelId)).toBe(false);
  });
});

describe("grade 5 slice 4: two rules and the coordinate plane (5.OA.B.3, 5.G.A)", () => {
  const NEW_LEVELS: [string, string, string, string[]][] = [
    // game, new level, grade 4 top level, standards
    ["patterns", "twoRules", "grow", ["5.OA.B.3"]],
    ["grid", "coords", "side", ["5.G.A.1", "5.G.A.2"]],
  ];
  const BELOW_FIVE: Grade[] = ["PK", "K", "1", "2", "3", "4"];

  it("slots each new level last in its game and opens it first for grade 5", () => {
    for (const [gameId, levelId, top] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      const ids = game.levels.map((row) => row.id);
      expect(ids.indexOf(levelId), gameId).toBe(ids.indexOf(top) + 1);
      expect(game.isLevel(levelId)).toBe(true);
      expect(game.defaultLevel("5")).toBe(levelId);
      const window = playWindow(ids, gameId, "5", false);
      expect(window.start).toBe(levelId);
      expect(window.ids).toEqual([top, levelId]);
    }
  });

  it("never opens a new level below grade 5 unless challenge ahead is on", () => {
    for (const [gameId, levelId, top] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      const ids = game.levels.map((row) => row.id);
      for (const grade of BELOW_FIVE) {
        expect(playWindow(ids, gameId, grade, false).ids, `${gameId} grade ${grade}`).not.toContain(levelId);
        expect(levelAllowed(ids, gameId, grade, levelId, false, "easy"), `${gameId} grade ${grade} easy`).toBe(false);
        expect(levelAllowed(ids, gameId, grade, levelId, false, "medium"), `${gameId} grade ${grade} medium`).toBe(false);
      }
      expect(playWindow(ids, gameId, "4", false).ids.at(-1)).toBe(top);
      expect(playWindow(ids, gameId, "4", true).ids).toContain(levelId);
    }
  });

  it("ties each new level to its grade 5 standards, and grade 5 only", () => {
    for (const [gameId, , , codes] of NEW_LEVELS) {
      expect(GRADE_BANDS[gameId]?.["5"].standards).toEqual(codes);
      for (const grade of BELOW_FIVE) expect(GRADE_BANDS[gameId]?.[grade].standards.some((item) => item.startsWith("5."))).toBe(false);
    }
  });

  it("serves in-range cards per new level with four distinct tiles and one right answer, in every locale", () => {
    const locales: Locale[] = ["en", "es", "pt", "fr", "zh", "hi", "ar"];
    try {
      for (const locale of locales) {
        setLocale(locale);
        for (const [gameId, levelId] of NEW_LEVELS) {
          const game = GAMES.find((item) => item.id === gameId)!;
          for (let i = 0; i < (locale === "en" ? 600 : 80); i += 1) {
            const question = game.makeQuestion(rngFromSeed(`g5s4-${locale}-${gameId}-${i}`), levelId);
            expect(question.skill).toBe(`${gameId}:${levelId}`);
            expect(question.choices).toHaveLength(4);
            expect(new Set(question.choices).size).toBe(4);
            expect(question.choices.filter((choice) => choice === question.answer)).toHaveLength(1);
            expect(question.choices.some((choice) => /^no \d/.test(choice))).toBe(false);
            expect(question.title.length).toBeGreaterThan(0);
            assertQuestion("5", levelId, question);
          }
        }
      }
    } finally {
      setLocale("en");
    }
  });

  it("never serves new content to grades below 5 in 400 draws", () => {
    for (const [gameId, levelId] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      const ids = game.levels.map((row) => row.id);
      for (const grade of BELOW_FIVE) {
        const window = playWindow(ids, gameId, grade, false);
        for (let i = 0; i < 400 && window.ids.length > 0; i += 1) {
          const level = window.ids[i % window.ids.length]!;
          expect(game.makeQuestion(rngFromSeed(`g5s4-leak-${gameId}-${grade}-${i}`), level).skill).not.toBe(`${gameId}:${levelId}`);
        }
      }
    }
  });

  it("has no hands-on build card for the new levels", () => {
    for (const [gameId, levelId] of NEW_LEVELS) expect(hasHandsCard(gameId, levelId)).toBe(false);
  });
});

describe("grade 5 summit boss (mixed grade 5 review)", () => {
  const BELOW_FIVE: Grade[] = ["PK", "K", "1", "2", "3", "4"];
  const summit = GAMES.find((game) => game.id === "summit")!;
  const ids = summit.levels.map((row) => row.id);

  it("is a boss-only grade 5 island, and mixes cards from other games", () => {
    expect(GAMES.map((row) => row.id).slice(-3)).toEqual(["summit", "balance", "keystone"]);
    expect(summit.audience).toBe("Grade 5 boss");
    expect(summit.mixed).toBe(true);
    expect(ids).toEqual(["mix"]);
    expect(hasHandsCard("summit", "mix")).toBe(false);
  });

  it("stays locked below grade 5, even with challenge ahead on", () => {
    for (const grade of BELOW_FIVE) {
      for (const challenge of [false, true]) {
        expect(playWindow(ids, "summit", grade, challenge).ids, `${grade} ${challenge}`).toEqual([]);
        expect(levelAllowed(ids, "summit", grade, "mix", challenge)).toBe(false);
      }
      expect(GRADE_BANDS.summit![grade]!.offer).toBe("later");
      expect(bossReady(blankChild({ grade }).journey, "summit", grade)).toBe(false);
      for (let i = 0; i < 50; i += 1) {
        expect(makeBossRound("summit", "mix", rngFromSeed(`summit-low-${grade}-${i}`), [], undefined, { grade, crown: false, challengeAhead: true })).toEqual([]);
      }
    }
    expect(playWindow(ids, "summit", "5", false).ids).toEqual(["mix"]);
  });

  it("asks five different grade 5 skills in every boss round, each inside the grade 5 map", () => {
    for (let i = 0; i < 300; i += 1) {
      const round = makeBossRound("summit", "mix", rngFromSeed(`summit-boss-${i}`), [], undefined, { grade: "5", crown: i % 3 === 0, challengeAhead: false });
      expect(round).toHaveLength(5);
      expect(new Set(round.map((q) => q.game)).size).toBe(5);
      for (const question of round) {
        expect(SUMMIT_SKILLS).toContain(question.skill);
        const [gameId, level] = question.skill.split(":") as [string, string];
        expect(question.game).toBe(gameId);
        expect(bandFor(gameId, "5")?.levels ?? []).toContain(level);
        for (const grade of BELOW_FIVE) expect(playWindow(GAMES.find((g) => g.id === gameId)!.levels.map((r) => r.id), gameId, grade, false).ids).not.toContain(level);
        expect(new Set(question.choices).size).toBe(question.choices.length);
        expect(question.choices).toContain(question.answer);
        assertQuestion("5", level, question);
      }
    }
  });

  it("keeps practice and try-one-like-it cards on grade 5 skills", () => {
    for (let i = 0; i < 300; i += 1) {
      const question = makeQuestion("summit", "mix", rngFromSeed(`summit-mix-${i}`));
      expect(SUMMIT_SKILLS).toContain(question.skill);
      const level = question.skill.split(":")[1]!;
      expect(makeQuestion("summit", level, rngFromSeed(`summit-like-${i}`)).skill).toBe(question.skill);
    }
  });

  it("waits for a grade 5 child until beaten, and a win does not move the path", () => {
    const child = blankChild({ name: "Noor", grade: "5" });
    expect(bossReady(child.journey, "summit", "5")).toBe(true);
    const before = normalizeJourney(child.journey, "5");
    const lost = advanceJourney(child.journey, { game: "summit", correct: 2, total: 5, boss: true }, "5");
    expect(lost.bosses).not.toContain("summit");
    const won = advanceJourney(child.journey, { game: "summit", correct: 4, total: 5, boss: true }, "5");
    expect(won.bosses).toContain("summit");
    expect(won.trails).toEqual(before.trails);
    expect(bossReady(won, "summit", "5")).toBe(false);
    const grade4 = advanceJourney(blankChild({ name: "Sam", grade: "4" }).journey, { game: "summit", correct: 5, total: 5, boss: true }, "4");
    expect(grade4.bosses).not.toContain("summit");
  });
});

describe("grade 6 slice 1: expressions, fraction division, GCF and LCM", () => {
  const NEW_LEVELS: [string, string, string, string[]][] = [
    // game, new level, grade 5 top level, standards
    ["variables", "exprEval", "orderOps", ["6.EE.A.1", "6.EE.A.2", "6.EE.A.3", "6.EE.A.4"]],
    ["variables", "exponents", "orderOps", ["6.EE.A.1", "6.EE.A.2", "6.EE.A.3", "6.EE.A.4"]],
    ["fractions", "fracDiv", "fracTimes", ["6.NS.A.1"]],
    ["patterns", "gcfLcm", "twoRules", ["6.NS.B.4"]],
  ];
  const BELOW_SIX: Grade[] = ["PK", "K", "1", "2", "3", "4", "5"];

  it("slots each new level last in its game and opens the new work first for grade 6", () => {
    const variables = GAMES.find((item) => item.id === "variables")!;
    expect(variables.levels.map((row) => row.id).slice(-2)).toEqual(["exprEval", "exponents"]);
    expect(variables.defaultLevel("6")).toBe("exprEval");
    const vIds = variables.levels.map((row) => row.id);
    expect(playWindow(vIds, "variables", "6", false).start).toBe("exprEval");
    expect(playWindow(vIds, "variables", "6", false).ids).toEqual(["orderOps", "exprEval", "exponents"]);

    const fractions = GAMES.find((item) => item.id === "fractions")!;
    const fIds = fractions.levels.map((row) => row.id);
    expect(fIds.at(-1)).toBe("fracDiv");
    expect(fractions.defaultLevel("6")).toBe("fracDiv");
    expect(playWindow(fIds, "fractions", "6", false).start).toBe("fracDiv");
    expect(playWindow(fIds, "fractions", "6", false).ids).toEqual(["fracTimes", "fracDiv"]);

    const patterns = GAMES.find((item) => item.id === "patterns")!;
    const pIds = patterns.levels.map((row) => row.id);
    expect(pIds.at(-1)).toBe("gcfLcm");
    expect(patterns.defaultLevel("6")).toBe("gcfLcm");
    expect(playWindow(pIds, "patterns", "6", false).start).toBe("gcfLcm");
    expect(playWindow(pIds, "patterns", "6", false).ids).toEqual(["twoRules", "gcfLcm"]);
  });

  it("never opens a new level below grade 6 unless challenge ahead is on", () => {
    for (const [gameId, levelId, top] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      const ids = game.levels.map((row) => row.id);
      for (const grade of BELOW_SIX) {
        expect(playWindow(ids, gameId, grade, false).ids, `${gameId} grade ${grade}`).not.toContain(levelId);
        expect(levelAllowed(ids, gameId, grade, levelId, false, "easy"), `${gameId} grade ${grade} easy`).toBe(false);
        expect(levelAllowed(ids, gameId, grade, levelId, false, "medium"), `${gameId} grade ${grade} medium`).toBe(false);
      }
      expect(playWindow(ids, gameId, "5", false).ids.at(-1)).toBe(top);
      expect(playWindow(ids, gameId, "5", true).ids).toContain(levelId);
    }
  });

  it("ties each new level to its grade 6 standards, and grade 6 only", () => {
    expect(GRADE_BANDS.variables?.["6"].standards).toEqual(["6.EE.A.1", "6.EE.A.2", "6.EE.A.3", "6.EE.A.4"]);
    expect(GRADE_BANDS.fractions?.["6"].standards).toEqual(["6.NS.A.1"]);
    expect(GRADE_BANDS.patterns?.["6"].standards).toEqual(["6.NS.B.4"]);
    for (const grade of BELOW_SIX) {
      for (const row of Object.values(GRADE_BANDS)) {
        expect(row[grade].standards.some((code) => code.startsWith("6."))).toBe(false);
      }
    }
  });

  it("serves in-range cards with four distinct tiles, no negatives, and letters only in grade 6", () => {
    const locales: Locale[] = ["en", "es", "pt", "fr", "zh", "hi", "ar"];
    try {
      for (const locale of locales) {
        setLocale(locale);
        for (const [gameId, levelId] of NEW_LEVELS) {
          const game = GAMES.find((item) => item.id === gameId)!;
          for (let i = 0; i < (locale === "en" ? 200 : 40); i += 1) {
            const question = game.makeQuestion(rngFromSeed(`g6s1-${locale}-${gameId}-${levelId}-${i}`), levelId);
            expect(question.skill).toBe(`${gameId}:${levelId}`);
            expect(question.choices).toHaveLength(4);
            expect(new Set(question.choices).size).toBe(4);
            expect(question.choices.filter((choice) => choice === question.answer)).toHaveLength(1);
            const blob = `${question.title} ${question.hint} ${question.answer} ${question.choices.join(" ")}`;
            expect(blob).not.toMatch(/(?<![0-9./xnyXNY ])-\d/);
            expect(blob).not.toMatch(/−\d/);
            assertQuestion("6", levelId, question);
          }
        }
      }
    } finally {
      setLocale("en");
    }
  });

  it("never serves new content to grades below 6 in 400 draws", () => {
    for (const [gameId, levelId] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      const ids = game.levels.map((row) => row.id);
      for (const grade of BELOW_SIX) {
        const window = playWindow(ids, gameId, grade, false);
        for (let i = 0; i < 400 && window.ids.length > 0; i += 1) {
          expect(game.makeQuestion(rngFromSeed(`g6s1-leak-${gameId}-${grade}-${i}`), window.ids[i % window.ids.length]!).skill).not.toBe(`${gameId}:${levelId}`);
        }
      }
    }
  });

  it("Easy, Medium and Hard work for the new levels, and questions are not auto-read", () => {
    expect(autoSpeakGrade("6")).toBe(false);
    for (const [gameId, levelId] of NEW_LEVELS) {
      const game = GAMES.find((item) => item.id === gameId)!;
      const ids = game.levels.map((row) => row.id);
      expect(levelAllowed(ids, gameId, "6", levelId, false, "medium")).toBe(true);
      expect(levelAllowed(ids, gameId, "6", levelId, false, "hard")).toBe(true);
      // Easy stays in the window; expressions Easy may stay on the first new level.
      const easy = levelAllowed(ids, gameId, "6", levelId, false, "easy");
      if (levelId === "exponents") expect(easy).toBe(false);
      else expect(easy).toBe(true);
      expect(hasHandsCard(gameId, levelId)).toBe(false);
    }
  });
});

describe("grade 6 slice 2: Balance Scale one-step equations", () => {
  const LEVELS = ["addsub", "times", "divide", "mix"] as const;
  const BELOW_SIX: Grade[] = ["PK", "K", "1", "2", "3", "4", "5"];

  it("appends a grade 6 only game and opens add and subtract first", () => {
    const game = GAMES.find((item) => item.id === "balance")!;
    expect(GAMES.at(-2)?.id).toBe("balance");
    expect(GAMES.at(-1)?.id).toBe("keystone");
    expect(game.levels.map((row) => row.id)).toEqual(["addsub", "times", "divide", "mix"]);
    expect(game.defaultLevel("6")).toBe("addsub");
    const ids = game.levels.map((row) => row.id);
    expect(playWindow(ids, "balance", "6", false).start).toBe("addsub");
    expect(playWindow(ids, "balance", "6", false).ids).toEqual(["addsub", "times", "divide", "mix"]);
    expect(GRADE_BANDS.balance?.["6"].standards).toEqual(["6.EE.B.5", "6.EE.B.7"]);
  });

  it("never opens below grade 6 unless challenge ahead is on", () => {
    const game = GAMES.find((item) => item.id === "balance")!;
    const ids = game.levels.map((row) => row.id);
    for (const grade of BELOW_SIX) {
      expect(playWindow(ids, "balance", grade, false).ids, `grade ${grade}`).toEqual([]);
      expect(playWindow(ids, "balance", grade, false).offer).toBe("later");
      expect(levelAllowed(ids, "balance", grade, "addsub", false, "medium"), `grade ${grade}`).toBe(false);
      expect(playWindow(ids, "balance", grade, true).ids).toContain("addsub");
    }
  });

  it("ties the new game to grade 6 standards, and grade 6 only", () => {
    for (const grade of BELOW_SIX) {
      for (const row of Object.values(GRADE_BANDS)) {
        expect(row[grade].standards.some((code) => code.startsWith("6."))).toBe(false);
      }
    }
    expect(GRADE_BANDS.balance?.["6"].standards.every((code) => code.startsWith("6.EE.B"))).toBe(true);
  });

  it("serves in-range cards with four distinct tiles, no negatives, and x always a whole number", () => {
    const game = GAMES.find((item) => item.id === "balance")!;
    const locales: Locale[] = ["en", "es", "pt", "fr", "zh", "hi", "ar"];
    try {
      for (const locale of locales) {
        setLocale(locale);
        for (const levelId of LEVELS) {
          for (const prefer of [[], ["ease:gentle"], ["ease:firm"]]) {
            for (let i = 0; i < (locale === "en" ? 80 : 20); i += 1) {
              const question = game.makeQuestion(rngFromSeed(`g6s2-${locale}-${levelId}-${prefer.join(",")}-${i}`), levelId, prefer);
              expect(question.skill).toBe(`balance:${levelId}`);
              expect(question.game).toBe("balance");
              expect(question.choices).toHaveLength(4);
              expect(new Set(question.choices).size).toBe(4);
              expect(question.choices.filter((choice) => choice === question.answer)).toHaveLength(1);
              const blob = `${question.title} ${question.hint} ${question.answer} ${question.choices.join(" ")}`;
              expect(blob).not.toMatch(/(?<![0-9./xnyXNY ])-\d/);
              expect(blob).not.toMatch(/−\d/);
              assertQuestion("6", levelId, question);
            }
          }
        }
      }
    } finally {
      setLocale("en");
    }
  });

  it("Easy, Medium and Hard change the starting equation type, and questions are not auto-read", () => {
    expect(autoSpeakGrade("6")).toBe(false);
    const game = GAMES.find((item) => item.id === "balance")!;
    const ids = game.levels.map((row) => row.id);
    expect(tierWindow(ids, "balance", "6", false, "medium").start).toBe("addsub");
    expect(tierWindow(ids, "balance", "6", false, "easy").ids).toEqual(["addsub"]);
    expect(tierWindow(ids, "balance", "6", false, "hard").start).toBe("mix");
    expect(hasHandsCard("balance", "addsub")).toBe(false);
    expect(hasHandsCard("balance", "mix")).toBe(false);
    for (const levelId of LEVELS) {
      expect(levelAllowed(ids, "balance", "6", levelId, false, "medium")).toBe(true);
      expect(levelAllowed(ids, "balance", "6", levelId, false, "hard")).toBe(true);
    }
    expect(levelAllowed(ids, "balance", "6", "mix", false, "easy")).toBe(false);
  });
});


describe("grade 6 keystone boss (mixed grade 6 review)", () => {
  const BELOW_SIX: Grade[] = ["PK", "K", "1", "2", "3", "4", "5"];
  const keystone = GAMES.find((game) => game.id === "keystone")!;
  const ids = keystone.levels.map((row) => row.id);

  it("is a boss-only grade 6 island, and mixes cards from other games", () => {
    expect(GAMES.map((row) => row.id).slice(-3)).toEqual(["summit", "balance", "keystone"]);
    expect(keystone.audience).toBe("Grade 6 boss");
    expect(keystone.mixed).toBe(true);
    expect(ids).toEqual(["review"]);
    expect(hasHandsCard("keystone", "review")).toBe(false);
  });

  it("stays locked below grade 6, even with challenge ahead on", () => {
    for (const grade of BELOW_SIX) {
      for (const challenge of [false, true]) {
        expect(playWindow(ids, "keystone", grade, challenge).ids, `${grade} ${challenge}`).toEqual([]);
        expect(levelAllowed(ids, "keystone", grade, "review", challenge)).toBe(false);
      }
      expect(GRADE_BANDS.keystone![grade]!.offer).toBe("later");
      expect(bossReady(blankChild({ grade }).journey, "keystone", grade)).toBe(false);
      for (let i = 0; i < 50; i += 1) {
        expect(makeBossRound("keystone", "review", rngFromSeed(`keystone-low-${grade}-${i}`), [], undefined, { grade, crown: false, challengeAhead: true })).toEqual([]);
      }
    }
    expect(playWindow(ids, "keystone", "6", false).ids).toEqual(["review"]);
  });

  it("asks five different grade 6 skills in every boss round, each inside the grade 6 map", () => {
    for (let i = 0; i < 300; i += 1) {
      const round = makeBossRound("keystone", "review", rngFromSeed(`keystone-boss-${i}`), [], undefined, { grade: "6", crown: i % 3 === 0, challengeAhead: false });
      expect(round).toHaveLength(5);
      expect(new Set(round.map((q) => q.skill)).size).toBe(5);
      expect(round.some((q) => q.game === "variables")).toBe(true);
      expect(round.some((q) => q.game === "fractions")).toBe(true);
      expect(round.some((q) => q.game === "patterns")).toBe(true);
      expect(round.some((q) => q.game === "balance")).toBe(true);
      for (const question of round) {
        expect(KEYSTONE_SKILLS).toContain(question.skill);
        const [gameId, level] = question.skill.split(":") as [string, string];
        expect(question.game).toBe(gameId);
        expect(bandFor(gameId, "6")?.levels ?? []).toContain(level);
        for (const grade of BELOW_SIX) expect(playWindow(GAMES.find((g) => g.id === gameId)!.levels.map((r) => r.id), gameId, grade, false).ids).not.toContain(level);
        expect(new Set(question.choices).size).toBe(question.choices.length);
        expect(question.choices).toContain(question.answer);
        const blob = `${question.title} ${question.hint} ${question.answer} ${question.choices.join(" ")}`;
        expect(blob).not.toMatch(/(?<![0-9./xnyXNY ])-\d/);
        expect(blob).not.toMatch(/−\d/);
        assertQuestion("6", level, question);
      }
    }
  });

  it("keeps practice and try-one-like-it cards on grade 6 skills, with hints in all 7 languages", () => {
    const locales: Locale[] = ["en", "es", "pt", "fr", "zh", "hi", "ar"];
    try {
      for (const locale of locales) {
        setLocale(locale);
        for (let i = 0; i < (locale === "en" ? 80 : 20); i += 1) {
          const question = makeQuestion("keystone", "review", rngFromSeed(`keystone-mix-${locale}-${i}`));
          expect(KEYSTONE_SKILLS).toContain(question.skill);
          expect(question.hint.length).toBeGreaterThan(0);
          const level = question.skill.split(":")[1]!;
          expect(makeQuestion("keystone", level, rngFromSeed(`keystone-like-${locale}-${i}`)).skill).toBe(question.skill);
        }
      }
    } finally {
      setLocale("en");
    }
  });

  it("waits for a grade 6 child until beaten, and a win does not move the path", () => {
    const child = blankChild({ name: "Noor", grade: "6" });
    expect(bossReady(child.journey, "keystone", "6")).toBe(true);
    const before = normalizeJourney(child.journey, "6");
    const lost = advanceJourney(child.journey, { game: "keystone", correct: 2, total: 5, boss: true }, "6");
    expect(lost.bosses).not.toContain("keystone");
    const won = advanceJourney(child.journey, { game: "keystone", correct: 4, total: 5, boss: true }, "6");
    expect(won.bosses).toContain("keystone");
    expect(won.trails).toEqual(before.trails);
    expect(bossReady(won, "keystone", "6")).toBe(false);
    const grade5 = advanceJourney(blankChild({ name: "Sam", grade: "5" }).journey, { game: "keystone", correct: 5, total: 5, boss: true }, "5");
    expect(grade5.bosses).not.toContain("keystone");
  });

  it("leaves the grade 5 Summit unchanged", () => {
    const summit = GAMES.find((game) => game.id === "summit")!;
    expect(summit.audience).toBe("Grade 5 boss");
    expect(playWindow(summit.levels.map((row) => row.id), "summit", "5", false).ids).toEqual(["mix"]);
    expect(playWindow(summit.levels.map((row) => row.id), "summit", "6", false).ids).toEqual([]);
    expect(bossReady(blankChild({ grade: "5" }).journey, "summit", "5")).toBe(true);
    expect(bossReady(blankChild({ grade: "6" }).journey, "summit", "6")).toBe(false);
    expect(makeBossRound("summit", "mix", rngFromSeed("keystone-summit-stays"), [], undefined, { grade: "5", crown: false, challengeAhead: false })).toHaveLength(5);
    expect(makeBossRound("summit", "mix", rngFromSeed("keystone-summit-g6"), [], undefined, { grade: "6", crown: false, challengeAhead: false })).toEqual([]);
  });

  it("does not auto-read Keystone questions", () => {
    expect(autoSpeakGrade("6")).toBe(false);
  });
});

describe("drop-off grade guardrails", () => {
  it("keeps Fair Shares offered from Pre-K through grade 6", () => {
    for (const grade of GRADES) {
      expect(bandFor("share", grade)?.offer, grade).not.toBe("later");
      expect(bandFor("share", grade)?.start, grade).toBeTruthy();
    }
    expect(bandFor("share", "1")?.start).toBe("pairs");
    expect(bandFor("share", "4")?.start).toBe("left");
    expect(bandFor("share", "5")?.start).toBe("longDiv");
  });

  it("does not auto-read Sharing questions", () => {
    expect(autoSpeakGrade("1")).toBe(false);
    expect(autoSpeakGrade("4")).toBe(false);
  });
});

describe("new printable worksheet types use the grade map", () => {
  function expectSheet(slug: string, game: string, label: string, levels: readonly string[]) {
    const sheet = WORKSHEETS.find((row) => row.slug === slug);
    expect(sheet, slug).toBeTruthy();
    expect(sheet!.game).toBe(game);
    expect([...sheet!.levels]).toEqual([...levels]);
    expect(sheetRangeLabel(gradeSpan(contentGrades(sheet!.game, sheet!.levels)))).toBe(label);
    expect(sheet!.title).toContain(`(${label})`);
  }

  it("labels times tables facts grades 2–4, and money and clock faces from the map (grades 1–2)", () => {
    // Grade 3 reviews the same money and telling-time levels first taught in grades 1–2,
    // so the grade map labels those mixed sheets 1–2, not 1–3.
    expectSheet("multiplication-facts", "times", "Grades 2–4", ["twos", "mix", "toTen", "factors"]);
    expectSheet("coins-and-bills", "money", "Grades 1–2", ["count", "change", "dollars"]);
    expectSheet("clock-faces", "time", "Grades 1–2", ["half", "quarter", "fives"]);
  });
});
