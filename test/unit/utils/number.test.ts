import { describe, expect, test } from "bun:test";
import { toPlainDecimal } from "@/utils/number";

describe("toPlainDecimal", () => {
	test.each([
		[1e-7, "0.0000001"],
		[1e-11, "0.00000000001"],
		[1.5e-7, "0.00000015"],
		[-2.5e-7, "-0.00000025"],
		[1e21, "1000000000000000000000"],
		[1.5e21, "1500000000000000000000"],
		[-1.234e22, "-12340000000000000000000"],
	])("expands scientific notation %p -> %p", (input, expected) => {
		expect(toPlainDecimal(input)).toBe(expected);
	});

	test.each([
		[0, "0"],
		[-0, "0"],
		[1, "1"],
		[3.5, "3.5"],
		[-1.57079633, "-1.57079633"],
		[100, "100"],
		[0.000001, "0.000001"],
	])("keeps plain numbers untouched %p -> %p", (input, expected) => {
		expect(toPlainDecimal(input)).toBe(expected);
	});

	test.each([
		["3.14159300", "3.14159300"],
		["0x00000000", "0x00000000"],
		["", ""],
		["abc", "abc"],
	])("returns non-scientific strings as-is %p", (input, expected) => {
		expect(toPlainDecimal(input)).toBe(expected);
	});

	test.each([
		["1E-3", "0.001"],
		["1.23e+5", "123000"],
		["1.23e1", "12.3"],
		["1.2345e2", "123.45"],
		["12.5e-1", "1.25"],
		["5e0", "5"],
	])("parses scientific strings %p -> %p", (input, expected) => {
		expect(toPlainDecimal(input)).toBe(expected);
	});

	test("result parses back to the same number", () => {
		for (const n of [1e-7, 2.5e-9, 7.77e-15, 1e21, 9.99e25]) {
			const plain = toPlainDecimal(n);
			expect(plain).not.toMatch(/e/i);
			expect(Number(plain)).toBe(n);
		}
	});
});
