import { describe, expect, test } from "bun:test";
import { binaryToDecimal, decimalToBinary } from "@/utils/binary";

describe("decimalToBinary", () => {
	test("pads to 32 bits by default", () => {
		expect(decimalToBinary(0)).toBe("0".repeat(32));
		expect(decimalToBinary(1)).toBe(`${"0".repeat(31)}1`);
		expect(decimalToBinary(4294967295)).toBe("1".repeat(32));
	});

	test("matches known carcols sequencer values", () => {
		expect(decimalToBinary(1431655765)).toBe("01".repeat(16));
		expect(decimalToBinary(2863311530)).toBe("10".repeat(16));
	});

	test("respects custom length", () => {
		expect(decimalToBinary(5, 8)).toBe("00000101");
	});

	test("does not truncate values longer than length", () => {
		expect(decimalToBinary(255, 4)).toBe("11111111");
	});

	test("treats negative numbers as unsigned 32-bit", () => {
		expect(decimalToBinary(-1)).toBe("1".repeat(32));
	});
});

describe("binaryToDecimal", () => {
	test("parses binary strings", () => {
		expect(binaryToDecimal("0")).toBe(0);
		expect(binaryToDecimal("101")).toBe(5);
		expect(binaryToDecimal("1".repeat(32))).toBe(4294967295);
	});

	test("round-trips with decimalToBinary", () => {
		for (const n of [0, 1, 42, 1431655765, 2863486250, 4294967295]) {
			expect(binaryToDecimal(decimalToBinary(n))).toBe(n);
		}
	});
});
