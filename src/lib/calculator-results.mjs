import {
  chart,
  calculate,
  reduceNumber,
  numerology,
  sign,
  house,
  place,
  rashi,
  lord,
  rulers,
} from "./jyotish.mjs";
import { getTool } from "./calculator-list.mjs";

const themes = [
  "",
  "Initiative",
  "Cooperation",
  "Expression",
  "Structure",
  "Change",
  "Care",
  "Reflection",
  "Ambition",
  "Completion",
];
const graha = [
  "",
  "Sun",
  "Moon",
  "Jupiter",
  "Rahu",
  "Mercury",
  "Venus",
  "Ketu",
  "Saturn",
  "Mars",
];
const chaldean = ["AIJQY", "BKR", "CGLS", "DMT", "EHNX", "UVW", "OZ", "FP"];
const sum = (arr) => arr.reduce((a, b) => a + b, 0);
const digits = (s) => sum([...String(s)].map(Number));
function letters(name) {
  const s = name.normalize("NFD").replace(/\p{M}/gu, "").trim().toUpperCase();
  if (!/^[A-Z .’'-]+$/.test(s) || !/[A-Z]/.test(s))
    throw Error("Please write each name using English letters.");
  return s.replace(/[^A-Z]/g, "");
}
function number(name, system = "Pythagorean") {
  const values = Array.from(name, (c) =>
    system === "Chaldean"
      ? chaldean.findIndex((row) => row.includes(c)) + 1
      : reduceNumber(c.charCodeAt(0) - 64),
  );
  const total = sum(values);
  return { total, root: reduceNumber(total) };
}
function expression(n) {
  while (n > 9 && ![11, 22, 33].includes(n)) n = digits(n);
  return n;
}
function common(a, b) {
  const remaining = [...b];
  let shared = 0;
  for (const c of a) {
    const i = remaining.indexOf(c);
    if (i !== -1) {
      shared++;
      remaining.splice(i, 1);
    }
  }
  return shared;
}
function pairing(slug, a, b) {
  const shared = common(a, b),
    left = a.length + b.length - 2 * shared;
  if (slug === "flames") {
    const circle = [
      "Friends",
      "Love",
      "Affection",
      "Marriage",
      "Enemies",
      "Siblings",
    ];
    let pos = 0;
    const removed = [];
    while (left && circle.length > 1) {
      pos = (pos + left - 1) % circle.length;
      removed.push(circle.splice(pos, 1)[0][0]);
    }
    return [
      [
        "FLAMES",
        left ? circle[0] : "Identical letters",
        left
          ? "Elimination order · " + removed.join(" → ")
          : "Every letter cancelled, so there is no count for this round.",
      ],
      ["Matched pairs", shared],
      ["Letters remaining", left],
    ];
  }
  const similarity = (x, y) => 1 - Math.abs(x - y) / 8;
  if (slug === "name-compatibility") {
    const systems = ["Pythagorean", "Chaldean"];
    const similarityScore = Math.round(
      50 *
        sum(
          systems.map((system) =>
            similarity(number(a, system).root, number(b, system).root),
          ),
        ),
    );
    return [
      [
        "Name similarity",
        similarityScore + "%",
        "Average closeness of both pairs of roots on a scale from 1 to 9.",
      ],
    ]
      .concat(
        systems.map((system) => {
          const x = number(a, system).root,
            y = number(b, system).root;
          return [
            system,
            x + " & " + y,
            themes[x] +
              " and " +
              themes[y] +
              " · " +
              (x === y ? "same root" : "different roots"),
          ];
        }),
      )
      .concat([
        [
          "Combined number",
          number(a + b).root,
          "Pythagorean sum of both names.",
        ],
      ]);
  }
  const love = slug === "love";
  const select = (s) => s.replace(love ? /[^AEIOU]/g : /[AEIOU]/g, "") || s;
  const x = number(select(a)).root,
    y = number(select(b)).root;
  const overlap = (2 * shared) / (a.length + b.length);
  const score = Math.round(100 * (0.6 * similarity(x, y) + 0.4 * overlap));
  return [
    [
      love ? "Love score" : "Friendship score",
      score + "%",
      "60% number similarity and 40% letter overlap.",
    ],
    [
      love ? "Vowel numbers" : "Consonant numbers",
      x + " & " + y,
      "Uses all letters if the selected group is empty.",
    ],
    ["Letters in common", shared, "Repeated letters are paired once each."],
  ];
}
function dateRoots(date) {
  const [[, birth], [, path]] = numerology(date);
  return { birth, path };
}
function luckyName(s, date, system) {
  const { path, birth } = dateRoots(date),
    { root, total } = number(s, system);
  const target = [...new Set([birth, path])];
  const variants = new Set();
  for (let i = 0; i < s.length; i++) {
    const test = s.slice(0, i) + s[i] + s.slice(i);
    if (target.includes(number(test, system).root)) variants.add(test);
  }
  return [
    [system + " total", total],
    ["Name number", root, themes[root]],
    [
      "Birth day · Life path",
      birth + " · " + path,
      target.includes(root)
        ? "Your name matches a birth number."
        : "Your name has a different root.",
    ],
    [
      "Double-letter variants",
      [...variants].slice(0, 4).join(", ") || "No matching variant",
      "Only spellings that reach one of the two birth numbers are shown.",
    ],
  ];
}
function vehicle(date, value) {
  const { path, birth } = dateRoots(date);
  const suggestions = [];
  for (let i = 1000; i <= 9999 && suggestions.length < 5; i++) {
    if (reduceNumber(i) === path) suggestions.push(i);
  }
  const rows = [
    ["Birth day", birth],
    ["Life path", path],
    [
      "Example endings",
      suggestions.join(" · "),
      "Each four-digit number reduces to your life path.",
    ],
  ];
  if (value.trim()) {
    if (!/^[0-9]{1,4}$/.test(value.trim()))
      throw Error("Use the last one to four digits of the registration.");
    const total = digits(value.trim()),
      root = reduceNumber(total);
    rows.push(
      ["Digit sum", total],
      [
        "Vehicle root",
        root,
        root === path
          ? "Matches life path"
          : root === birth
            ? "Matches birth day"
            : "Different from both birth numbers",
      ],
    );
  }
  return rows;
}
function devotional(c) {
  const ak = rulers
    .slice()
    .sort((a, b) => (c.planets[b] % 30) - (c.planets[a] % 30))[0];
  const d9 = (x) => sign((x * 9) % 360);
  const karakamsha = d9(c.planets[ak]),
    twelfth = (karakamsha + 11) % 12;
  const occupants = Object.keys(c.planets).filter(
    (k) => d9(c.planets[k]) === twelfth,
  );
  const patrons = {
    Sun: "Rama",
    Moon: "Krishna",
    Mars: "Narasimha",
    Mercury: "Buddha",
    Jupiter: "Vamana",
    Venus: "Parashurama",
    Saturn: "Kurma",
    Rahu: "Varaha",
    Ketu: "Matsya",
  };
  const guides = occupants.length ? occupants : [rulers[lord[twelfth]]];
  return [
    [
      "Ishta Devata",
      guides.map((k) => patrons[k]).join(" · "),
      "Vaishnava planetary associations. Traditions differ.",
    ],
    ["Atmakaraka", ak, "Seven-planet method"],
    ["Karakamsha", rashi[karakamsha]],
    ["12th sign from Karakamsha", rashi[twelfth]],
    [
      occupants.length ? "D9 occupants" : "D9 sign lord",
      guides.join(" · "),
      occupants.length
        ? "All planets in this sign are included."
        : "The twelfth sign is empty, so its ruler is used.",
    ],
  ];
}
function age(date, today) {
  const start = new Date(date + "T00:00Z"),
    end = new Date(today + "T00:00Z");
  if (start > end) throw Error("Enter a date on or before today.");
  const y = start.getUTCFullYear(),
    m = start.getUTCMonth();
  let months = (end.getUTCFullYear() - y) * 12 + end.getUTCMonth() - m;
  const add = (n) =>
    Date.UTC(
      y,
      m + n,
      Math.min(
        start.getUTCDate(),
        new Date(Date.UTC(y, m + n + 1, 0)).getUTCDate(),
      ),
    );
  if (add(months) > +end) months--;
  const unit = (n, label) => n + " " + label + (n === 1 ? "" : "s");
  return [
    [
      "Age",
      [
        unit(Math.floor(months / 12), "year"),
        unit(months % 12, "month"),
        unit((+end - add(months)) / 86400000, "day"),
      ].join(", "),
    ],
    ["Total days", (+end - start) / 86400000],
    ["As of", today],
  ];
}
export function compute(slug, p, q, fields, today) {
  const tool = getTool(slug);
  if (!tool) throw Error("Select a calculator.");
  const { value = "", second = "", system = "Chaldean", year } = fields;
  if (tool.form === "names")
    return pairing(slug, letters(value), letters(second));
  switch (slug) {
    case "birth-natal-chart":
      return { natal: chart(p) };
    case "transit-chart": {
      const natal = chart(p),
        transit = chart(q);
      return {
        transit: { ...transit, rising: natal.rising },
        rows: Object.entries(transit.planets).map(([k, x]) => [
          k,
          place(x),
          "House " +
            house(x, natal.rising) +
            " from natal Lagna · House " +
            house(x, natal.moon) +
            " from birth Moon",
        ]),
      };
    }
    case "gemstone": {
      const c = chart(p),
        i = lord[sign(c.rising)];
      return [
        [
          "Traditional gemstone",
          [
            "Ruby",
            "Pearl",
            "Red coral",
            "Emerald",
            "Yellow sapphire",
            "Diamond",
            "Blue sapphire",
          ][i],
        ],
        ["Birth ascendant", place(c.rising)],
        [
          "Ruling planet",
          rulers[i],
          "This symbolic association uses only the ascendant ruler.",
        ],
      ];
    }
    case "ishta-devata":
      return devotional(chart(p));
    case "destiny-number": {
      const n = number(letters(value));
      return [
        [
          "Destiny number",
          expression(n.total),
          "Pythagorean method, retaining 11, 22 and 33.",
        ],
        ["Letter sum", n.total],
        ["Single-digit root", n.root, themes[n.root]],
      ];
    }
    case "name-numerology":
      return ["Chaldean", "Pythagorean"].map((k) => {
        const n = number(letters(value), k);
        return [k, n.root, "Letter sum " + n.total + " · " + themes[n.root]];
      });
    case "lucky-name-numerology":
      return luckyName(letters(value), p.date, system);
    case "mulank": {
      const { birth } = dateRoots(p.date);
      return [
        [
          "Mulank",
          birth,
          "Birth day " + p.date.slice(-2) + " · " + themes[birth],
        ],
        ["Traditional ruler", graha[birth]],
        ["Life path", dateRoots(p.date).path],
      ];
    }
    case "personal-year": {
      if (!Number.isInteger(+year) || year < 1900 || year > 2100)
        throw Error("Select a year between 1900 and 2100.");
      const base = digits(p.date.slice(5).replace("-", ""));
      return [-1, 0, 1].map((i) => {
        const n = reduceNumber(base + digits(+year + i));
        return [String(+year + i), n, themes[n]];
      });
    }
    case "lucky-vehicle-number":
      return vehicle(p.date, value);
    case "mobile-number-numerology": {
      if (!/^\d{10}$/.test(value)) throw Error("Enter exactly 10 digits.");
      const rows = calculate("Mobile number", p, value, today);
      if (p.date) {
        const { birth, path } = dateRoots(p.date);
        rows.push([
          "Birth day · Life path",
          birth + " · " + path,
          [birth, path].includes(rows[1][1])
            ? "Shares a root with your birthday."
            : "Different roots.",
        ]);
      }
      return rows;
    }
    case "age":
      return age(p.date, today);
    default:
      return calculate(
        { "shani-sade-sati": "Sade Sati", "kaal-sarp-dosh": "Kaal Sarp" }[
          slug
        ] || tool.title,
        p,
        value,
        today,
      );
  }
}
