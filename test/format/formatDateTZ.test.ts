import { expect, test } from "vite-plus/test";
import formatDate from "../../src/format/formatDate.ts";

const date = new Date("2023-01-01T12:00:00Z");

const expectedLocalTimes = {
  "America/Toronto": "7 a.m. ET",
  "America/Vancouver": "4 a.m. PT",
  UTC: "12 p.m. UTC",
} as const;

const expectedSystemTimeZone = process.env.EXPECTED_SYSTEM_TIME_ZONE;

test.skipIf(expectedSystemTimeZone === undefined)(
  "formatDate should use the system time zone when no override is provided",
  () => {
    if (
      expectedSystemTimeZone !== "America/Toronto" &&
      expectedSystemTimeZone !== "America/Vancouver" &&
      expectedSystemTimeZone !== "UTC"
    ) {
      throw new Error(`Unsupported expected system time zone: ${expectedSystemTimeZone}`);
    }
    expect(formatDate(date, "HH:MM period TZ")).toStrictEqual(
      expectedLocalTimes[expectedSystemTimeZone],
    );
  },
);

test("formatDate should respect timeZone option for 'HH:MM period TZ' regardless of system TZ", () => {
  // Canada/Eastern is UTC-5 in Jan
  const formattedET = formatDate(date, "HH:MM period TZ", {
    timeZone: "Canada/Eastern",
  });
  expect(formattedET).toStrictEqual("7 a.m. ET");

  // Canada/Pacific is UTC-8 in Jan
  const formattedPT = formatDate(date, "HH:MM period TZ", {
    timeZone: "Canada/Pacific",
  });
  expect(formattedPT).toStrictEqual("4 a.m. PT");
});

test("formatDate should respect timeZone option for 'Month DD, HH:MM period TZ' regardless of system TZ", () => {
  const formattedET = formatDate(date, "Month DD, HH:MM period TZ", {
    timeZone: "Canada/Eastern",
  });
  expect(formattedET).toStrictEqual("January 1, 7 a.m. ET");
});

test("formatDate should respect timeZone option for 'DayOfWeek, HH:MM period TZ' regardless of system TZ", () => {
  const formattedET = formatDate(date, "DayOfWeek, HH:MM period TZ", {
    timeZone: "Canada/Eastern",
  });
  expect(formattedET).toStrictEqual("Sunday, 7 a.m. ET");
});

test.each([
  ["2024-02-29T23:59:59.999Z", "2024-02-29"],
  ["2024-03-01T00:00:00.000Z", "2024-03-01"],
  ["0001-01-01T00:00:00Z", "0001-01-01"],
  ["0999-02-03T00:00:00Z", "0999-02-03"],
  ["9999-12-31T23:59:59.999Z", "9999-12-31"],
  ["0000-01-01T00:00:00Z", "0001-01-01"],
  ["-000001-01-01T00:00:00Z", "0002-01-01"],
  ["+010000-01-01T00:00:00Z", "10000-01-01"],
])("formatDate preserves the UTC calendar date for %s in both styles", (input, expected) => {
  const instant = new Date(input);
  expect(formatDate(instant, "YYYY-MM-DD", { utc: true })).toBe(expected);
  expect(formatDate(instant, "YYYY-MM-DD", { utc: true, style: "rc" })).toBe(expected);
});

test("formatDate uses the requested zone for YYYY-MM-DD unless UTC takes precedence", () => {
  const midnight = new Date("2024-03-01T00:00:00Z");
  expect(formatDate(midnight, "YYYY-MM-DD", { timeZone: "Canada/Pacific" })).toBe("2024-02-29");
  expect(formatDate(midnight, "YYYY-MM-DD", { timeZone: "Canada/Pacific", utc: true })).toBe(
    "2024-03-01",
  );
});

test("formatDate rejects invalid dates before formatting a UTC calendar date", () => {
  expect(() => formatDate(new Date(NaN), "YYYY-MM-DD", { utc: true })).toThrow(
    "Invalid Date is not a valid Date.",
  );
});

test("formatDate should respect utc option regardless of system TZ", () => {
  const formattedUTC = formatDate(date, "HH:MM period TZ", {
    utc: true,
  });
  expect(formattedUTC).toStrictEqual("12 p.m. UTC");
});

test("formatDate should respect timeZone option for French style regardless of system TZ", () => {
  const formattedHNE = formatDate(date, "HH:MM period TZ", {
    timeZone: "Canada/Eastern",
    style: "rc",
  });
  expect(formattedHNE).toStrictEqual("7 h HNE");
});

test("formatDate should ignore timeZone option if utc is true", () => {
  const formatted = formatDate(date, "HH:MM period TZ", {
    utc: true,
    timeZone: "Canada/Eastern",
  });
  expect(formatted).toStrictEqual("12 p.m. UTC");
});

const timeZoneCases = [
  {
    timeZone: "Canada/Atlantic",
    winter: ["8:15 a.m. AT", "8 h 15 HNA"],
    summer: ["9:15 a.m. AT", "9 h 15 HAA"],
  },
  {
    timeZone: "Canada/Central",
    winter: ["6:15 a.m. CT", "6 h 15 HNC"],
    summer: ["7:15 a.m. CT", "7 h 15 HAC"],
  },
  {
    timeZone: "Canada/Eastern",
    winter: ["7:15 a.m. ET", "7 h 15 HNE"],
    summer: ["8:15 a.m. ET", "8 h 15 HAE"],
  },
  {
    timeZone: "Canada/Mountain",
    winter: ["5:15 a.m. MT", "5 h 15 HNR"],
    summer: ["6:15 a.m. MT", "6 h 15 HAR"],
  },
  {
    timeZone: "Canada/Newfoundland",
    winter: ["8:45 a.m. GMT-3:30", "8 h 45 GMT-3:30"],
    summer: ["9:45 a.m. GMT-2:30", "9 h 45 GMT-2:30"],
  },
  {
    timeZone: "Canada/Pacific",
    winter: ["4:15 a.m. PT", "4 h 15 HNP"],
    summer: ["5:15 a.m. PT", "5 h 15 HAP"],
  },
  {
    timeZone: "Canada/Saskatchewan",
    winter: ["6:15 a.m. CT", "6 h 15 HNC"],
    summer: ["6:15 a.m. CT", "6 h 15 HNC"],
  },
  {
    timeZone: "Canada/Yukon",
    winter: ["5:15 a.m. GMT-7", "5 h 15 GMT-7"],
    summer: ["5:15 a.m. GMT-7", "5 h 15 GMT-7"],
  },
] as const;

test("formatDate should preserve CBC and RC output across Canadian zones and DST", () => {
  const winter = new Date("2023-01-01T12:15:00Z");
  const summer = new Date("2023-07-01T12:15:00Z");

  for (const testCase of timeZoneCases) {
    for (const [date, expected] of [
      [winter, testCase.winter],
      [summer, testCase.summer],
    ] as const) {
      expect(
        formatDate(date, "HH:MM period TZ", {
          timeZone: testCase.timeZone,
        }),
      ).toStrictEqual(expected[0]);
      expect(
        formatDate(date, "HH:MM period TZ", {
          timeZone: testCase.timeZone,
          style: "rc",
        }),
      ).toStrictEqual(expected[1]);
    }
  }
});
