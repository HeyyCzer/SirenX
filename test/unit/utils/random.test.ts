import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { getRandomInt } from "@/utils/random";

describe("getRandomInt", () => {
	afterEach(() => {
		(Math.random as any).mockRestore?.();
	});

	test("returns min when Math.random is 0", () => {
		spyOn(Math, "random").mockReturnValue(0);
		expect(getRandomInt(100, 99999)).toBe(100);
	});

	test("returns max when Math.random is near 1 (inclusive)", () => {
		spyOn(Math, "random").mockReturnValue(0.9999999);
		expect(getRandomInt(100, 99999)).toBe(99999);
	});

	test("always returns integers inside range", () => {
		for (let i = 0; i < 1000; i++) {
			const value = getRandomInt(1, 6);
			expect(Number.isInteger(value)).toBe(true);
			expect(value).toBeGreaterThanOrEqual(1);
			expect(value).toBeLessThanOrEqual(6);
		}
	});

	test("rounds fractional bounds inward", () => {
		for (let i = 0; i < 200; i++) {
			const value = getRandomInt(1.2, 2.8);
			expect(value).toBe(2);
		}
	});
});
