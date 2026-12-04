// Beginner problems: each program reads its input and prints an answer, so every
// problem works the same way in Python, C and C++. The starter code already reads
// the input; players only write the part marked TODO.
//
// Tests: `input` is fed to stdin, and stdout must match `expected` (trailing
// spaces and newlines are ignored).

const py = (read, todo) => `${read}\n\n# TODO: ${todo}\n`

const c = (read, todo) =>
  `#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n${indent(read)}\n\n    // TODO: ${todo}\n\n    return 0;\n}\n`

const cpp = (read, todo) =>
  `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n${indent(read)}\n\n    // TODO: ${todo}\n\n    return 0;\n}\n`

function indent(lines) {
  return lines
    .split("\n")
    .map((line) => `    ${line}`)
    .join("\n")
}

const READ = {
  int: {
    python: "n = int(input())",
    c: 'int n;\nscanf("%d", &n);',
    cpp: "int n;\ncin >> n;",
  },
  twoInts: {
    python: "a, b = map(int, input().split())",
    c: 'int a, b;\nscanf("%d %d", &a, &b);',
    cpp: "int a, b;\ncin >> a >> b;",
  },
  threeInts: {
    python: "a, b, c = map(int, input().split())",
    c: 'int a, b, c;\nscanf("%d %d %d", &a, &b, &c);',
    cpp: "int a, b, c;\ncin >> a >> b >> c;",
  },
  word: {
    python: "word = input()",
    c: 'char word[101];\nscanf("%100s", word);',
    cpp: "string word;\ncin >> word;",
  },
}

function problem({ id, title, prompt, read, todo, hint, examples, hidden }) {
  return {
    id,
    title,
    prompt,
    hint,
    starterCode: {
      python: py(READ[read].python, todo),
      c: c(READ[read].c, todo),
      cpp: cpp(READ[read].cpp, todo),
    },
    visibleTests: examples.map(([input, expected]) => ({ input, expected })),
    hiddenTests: hidden.map(([input, expected]) => ({ input, expected })),
  }
}

const problems = [
  problem({
    id: "hello",
    title: "Say Hello",
    prompt: "Read a name and greet it: print Hello, NAME!",
    read: "word",
    todo: 'print "Hello, " + the name + "!"',
    hint: "Join three pieces: the text Hello, then the name, then an exclamation mark.",
    examples: [["Ada", "Hello, Ada!"]],
    hidden: [
      ["Bob", "Hello, Bob!"],
      ["Megabyte", "Hello, Megabyte!"],
    ],
  }),
  problem({
    id: "add",
    title: "Add Two Numbers",
    prompt: "Read two whole numbers and print their sum.",
    read: "twoInts",
    todo: "print a + b",
    hint: "Just print a + b.",
    examples: [
      ["2 3", "5"],
      ["10 -4", "6"],
    ],
    hidden: [
      ["0 0", "0"],
      ["-5 -7", "-12"],
      ["1000 2000", "3000"],
    ],
  }),
  problem({
    id: "square",
    title: "Square It",
    prompt: "Read a number n and print n squared (n times n).",
    read: "int",
    todo: "print n * n",
    hint: "Multiply n by itself: n * n.",
    examples: [
      ["4", "16"],
      ["0", "0"],
    ],
    hidden: [
      ["-3", "9"],
      ["12", "144"],
    ],
  }),
  problem({
    id: "even-odd",
    title: "Even or Odd?",
    prompt: "Read a number. Print even if it is even, otherwise print odd.",
    read: "int",
    todo: "print even or odd",
    hint: "A number is even when n % 2 == 0 (the remainder after dividing by 2 is zero).",
    examples: [
      ["4", "even"],
      ["7", "odd"],
    ],
    hidden: [
      ["0", "even"],
      ["13", "odd"],
      ["100", "even"],
    ],
  }),
  problem({
    id: "bigger",
    title: "The Bigger One",
    prompt:
      "Read two numbers and print the bigger one. If they are equal, print either.",
    read: "twoInts",
    todo: "print the bigger of a and b",
    hint: "Use an if: if a > b print a, else print b.",
    examples: [
      ["3 9", "9"],
      ["5 2", "5"],
    ],
    hidden: [
      ["4 4", "4"],
      ["-1 -8", "-1"],
    ],
  }),
  problem({
    id: "max-of-three",
    title: "King of Three",
    prompt: "Read three numbers and print the largest.",
    read: "threeInts",
    todo: "print the largest of a, b and c",
    hint: "Keep a variable best = a. If b > best, best = b. If c > best, best = c. Print best.",
    examples: [
      ["1 5 3", "5"],
      ["9 2 7", "9"],
    ],
    hidden: [
      ["2 2 8", "8"],
      ["-4 -9 -1", "-1"],
      ["6 6 6", "6"],
    ],
  }),
  problem({
    id: "countdown",
    title: "Countdown",
    prompt:
      "Read n. Print the numbers from n down to 1, one per line, then print Liftoff!",
    read: "int",
    todo: "count down from n to 1, then print Liftoff!",
    hint: "Loop with i starting at n, going down while i >= 1. After the loop, print Liftoff!",
    examples: [["3", "3\n2\n1\nLiftoff!"]],
    hidden: [
      ["1", "1\nLiftoff!"],
      ["5", "5\n4\n3\n2\n1\nLiftoff!"],
    ],
  }),
  problem({
    id: "sum-to-n",
    title: "Add 'Em All",
    prompt: "Read n and print the sum 1 + 2 + … + n.",
    read: "int",
    todo: "add up 1 through n and print the total",
    hint: "Start total = 0, loop i from 1 to n adding i to total, then print total.",
    examples: [
      ["4", "10"],
      ["1", "1"],
    ],
    hidden: [
      ["10", "55"],
      ["100", "5050"],
    ],
  }),
  problem({
    id: "times-table",
    title: "Times Table",
    prompt: "Read n and print n x 1 = … up to n x 5 = …, one per line.",
    read: "int",
    todo: "print the 5 lines of n's times table",
    hint: "Loop i from 1 to 5 and print n, then ' x ', i, ' = ', then n * i.",
    examples: [["2", "2 x 1 = 2\n2 x 2 = 4\n2 x 3 = 6\n2 x 4 = 8\n2 x 5 = 10"]],
    hidden: [
      ["7", "7 x 1 = 7\n7 x 2 = 14\n7 x 3 = 21\n7 x 4 = 28\n7 x 5 = 35"],
      ["0", "0 x 1 = 0\n0 x 2 = 0\n0 x 3 = 0\n0 x 4 = 0\n0 x 5 = 0"],
    ],
  }),
  problem({
    id: "grade",
    title: "Report Card",
    prompt:
      "Read a score (0–100). Print A for 90+, B for 80–89, C for 70–79, otherwise F.",
    read: "int",
    todo: "print A, B, C or F",
    hint: "Check from the top down: if n >= 90 A, else if n >= 80 B, else if n >= 70 C, else F.",
    examples: [
      ["95", "A"],
      ["72", "C"],
    ],
    hidden: [
      ["90", "A"],
      ["89", "B"],
      ["80", "B"],
      ["50", "F"],
    ],
  }),
  problem({
    id: "fizzbuzz",
    title: "FizzBuzz (Just One)",
    prompt:
      "Read n. Print FizzBuzz if n is divisible by 3 and 5, Fizz if only by 3, Buzz if only by 5, otherwise print n.",
    read: "int",
    todo: "print FizzBuzz, Fizz, Buzz or the number",
    hint: "Check n % 15 == 0 first, then n % 3 == 0, then n % 5 == 0, else print n.",
    examples: [
      ["9", "Fizz"],
      ["15", "FizzBuzz"],
    ],
    hidden: [
      ["10", "Buzz"],
      ["7", "7"],
      ["30", "FizzBuzz"],
    ],
  }),
  problem({
    id: "count-vowels",
    title: "Vowel Hunter",
    prompt:
      "Read a lowercase word and print how many vowels (a, e, i, o, u) it has.",
    read: "word",
    todo: "count the vowels in word and print the count",
    hint: "Loop over each letter. If it is a, e, i, o or u, add 1 to a counter.",
    examples: [
      ["hello", "2"],
      ["sky", "0"],
    ],
    hidden: [
      ["programming", "3"],
      ["aeiou", "5"],
    ],
  }),
  problem({
    id: "reverse-word",
    title: "Backwards",
    prompt: "Read a word and print it backwards.",
    read: "word",
    todo: "print word reversed",
    hint: "Loop from the last letter to the first, printing each one (Python: word[::-1]).",
    examples: [
      ["abc", "cba"],
      ["hello", "olleh"],
    ],
    hidden: [
      ["racecar", "racecar"],
      ["a", "a"],
    ],
  }),
  problem({
    id: "stars",
    title: "Star Stairs",
    prompt:
      "Read n and print a triangle: 1 star on the first line, 2 on the second, … n on the last.",
    read: "int",
    todo: "print the star triangle",
    hint: "Use two loops: the outer one counts rows 1..n, the inner one prints that many stars, then a newline.",
    examples: [["3", "*\n**\n***"]],
    hidden: [
      ["1", "*"],
      ["5", "*\n**\n***\n****\n*****"],
    ],
  }),
  problem({
    id: "digit-sum",
    title: "Digit Sum",
    prompt: "Read a non-negative number and print the sum of its digits.",
    read: "int",
    todo: "add up the digits of n and print the total",
    hint: "While n > 0: add n % 10 to the total, then divide n by 10 (whole-number division).",
    examples: [
      ["123", "6"],
      ["5", "5"],
    ],
    hidden: [
      ["9999", "36"],
      ["0", "0"],
      ["1050", "6"],
    ],
  }),
]

export default problems

export function getProblem(id) {
  return problems.find((p) => p.id === id)
}
