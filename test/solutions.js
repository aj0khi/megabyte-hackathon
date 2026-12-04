// Reference solutions, used only by tests to prove every problem is solvable in
// every language (and that the tests themselves are right).
const cMain = (body) =>
  `#include <stdio.h>\n#include <string.h>\nint main(void) {\n${body}\nreturn 0;\n}\n`
const cppMain = (body) =>
  `#include <iostream>\n#include <string>\nusing namespace std;\nint main() {\n${body}\nreturn 0;\n}\n`

export default {
  hello: {
    python: 'name = input()\nprint("Hello, " + name + "!")',
    c: cMain(
      'char name[101]; scanf("%100s", name); printf("Hello, %s!\\n", name);',
    ),
    cpp: cppMain(
      'string name; cin >> name; cout << "Hello, " << name << "!" << endl;',
    ),
  },
  add: {
    python: "a, b = map(int, input().split())\nprint(a + b)",
    c: cMain('int a, b; scanf("%d %d", &a, &b); printf("%d\\n", a + b);'),
    cpp: cppMain("int a, b; cin >> a >> b; cout << a + b << endl;"),
  },
  square: {
    python: "n = int(input())\nprint(n * n)",
    c: cMain('int n; scanf("%d", &n); printf("%d\\n", n * n);'),
    cpp: cppMain("int n; cin >> n; cout << n * n << endl;"),
  },
  "even-odd": {
    python: 'n = int(input())\nprint("even" if n % 2 == 0 else "odd")',
    c: cMain(
      'int n; scanf("%d", &n); printf(n % 2 == 0 ? "even\\n" : "odd\\n");',
    ),
    cpp: cppMain(
      'int n; cin >> n; cout << (n % 2 == 0 ? "even" : "odd") << endl;',
    ),
  },
  bigger: {
    python: "a, b = map(int, input().split())\nprint(max(a, b))",
    c: cMain(
      'int a, b; scanf("%d %d", &a, &b); printf("%d\\n", a > b ? a : b);',
    ),
    cpp: cppMain("int a, b; cin >> a >> b; cout << max(a, b) << endl;"),
  },
  "max-of-three": {
    python: "a, b, c = map(int, input().split())\nprint(max(a, b, c))",
    c: cMain(
      'int a, b, c; scanf("%d %d %d", &a, &b, &c); int m = a; if (b > m) m = b; if (c > m) m = c; printf("%d\\n", m);',
    ),
    cpp: cppMain(
      "int a, b, c; cin >> a >> b >> c; cout << max(a, max(b, c)) << endl;",
    ),
  },
  countdown: {
    python:
      'n = int(input())\nfor i in range(n, 0, -1):\n    print(i)\nprint("Liftoff!")',
    c: cMain(
      'int n; scanf("%d", &n); for (int i = n; i >= 1; i--) printf("%d\\n", i); printf("Liftoff!\\n");',
    ),
    cpp: cppMain(
      'int n; cin >> n; for (int i = n; i >= 1; i--) cout << i << endl; cout << "Liftoff!" << endl;',
    ),
  },
  "sum-to-n": {
    python: "n = int(input())\nprint(sum(range(1, n + 1)))",
    c: cMain(
      'int n, t = 0; scanf("%d", &n); for (int i = 1; i <= n; i++) t += i; printf("%d\\n", t);',
    ),
    cpp: cppMain(
      "int n, t = 0; cin >> n; for (int i = 1; i <= n; i++) t += i; cout << t << endl;",
    ),
  },
  "times-table": {
    python:
      'n = int(input())\nfor i in range(1, 6):\n    print(f"{n} x {i} = {n * i}")',
    c: cMain(
      'int n; scanf("%d", &n); for (int i = 1; i <= 5; i++) printf("%d x %d = %d\\n", n, i, n * i);',
    ),
    cpp: cppMain(
      'int n; cin >> n; for (int i = 1; i <= 5; i++) cout << n << " x " << i << " = " << n * i << endl;',
    ),
  },
  grade: {
    python:
      'n = int(input())\nif n >= 90:\n    print("A")\nelif n >= 80:\n    print("B")\nelif n >= 70:\n    print("C")\nelse:\n    print("F")',
    c: cMain(
      'int n; scanf("%d", &n); if (n >= 90) puts("A"); else if (n >= 80) puts("B"); else if (n >= 70) puts("C"); else puts("F");',
    ),
    cpp: cppMain(
      'int n; cin >> n; cout << (n >= 90 ? "A" : n >= 80 ? "B" : n >= 70 ? "C" : "F") << endl;',
    ),
  },
  fizzbuzz: {
    python:
      'n = int(input())\nif n % 15 == 0:\n    print("FizzBuzz")\nelif n % 3 == 0:\n    print("Fizz")\nelif n % 5 == 0:\n    print("Buzz")\nelse:\n    print(n)',
    c: cMain(
      'int n; scanf("%d", &n); if (n % 15 == 0) puts("FizzBuzz"); else if (n % 3 == 0) puts("Fizz"); else if (n % 5 == 0) puts("Buzz"); else printf("%d\\n", n);',
    ),
    cpp: cppMain(
      'int n; cin >> n; if (n % 15 == 0) cout << "FizzBuzz"; else if (n % 3 == 0) cout << "Fizz"; else if (n % 5 == 0) cout << "Buzz"; else cout << n; cout << endl;',
    ),
  },
  "count-vowels": {
    python: 'word = input()\nprint(sum(1 for ch in word if ch in "aeiou"))',
    c: cMain(
      'char w[101]; scanf("%100s", w); int k = 0; for (int i = 0; w[i]; i++) if (strchr("aeiou", w[i])) k++; printf("%d\\n", k);',
    ),
    cpp: cppMain(
      'string w; cin >> w; int k = 0; for (char ch : w) if (string("aeiou").find(ch) != string::npos) k++; cout << k << endl;',
    ),
  },
  "reverse-word": {
    python: "word = input()\nprint(word[::-1])",
    c: cMain(
      "char w[101]; scanf(\"%100s\", w); for (int i = strlen(w) - 1; i >= 0; i--) putchar(w[i]); putchar('\\n');",
    ),
    cpp: cppMain(
      "string w; cin >> w; cout << string(w.rbegin(), w.rend()) << endl;",
    ),
  },
  stars: {
    python: 'n = int(input())\nfor i in range(1, n + 1):\n    print("*" * i)',
    c: cMain(
      "int n; scanf(\"%d\", &n); for (int i = 1; i <= n; i++) { for (int j = 0; j < i; j++) putchar('*'); putchar('\\n'); }",
    ),
    cpp: cppMain(
      "int n; cin >> n; for (int i = 1; i <= n; i++) cout << string(i, '*') << endl;",
    ),
  },
  "digit-sum": {
    python: "n = int(input())\nprint(sum(int(d) for d in str(n)))",
    c: cMain(
      'int n, t = 0; scanf("%d", &n); while (n > 0) { t += n % 10; n /= 10; } printf("%d\\n", t);',
    ),
    cpp: cppMain(
      "int n, t = 0; cin >> n; while (n > 0) { t += n % 10; n /= 10; } cout << t << endl;",
    ),
  },
}
