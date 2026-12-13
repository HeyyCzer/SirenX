import { describe, expect, test } from "bun:test";
import {
	cloneNestedKeys,
	createNestedKeys,
} from "@/services/xml-helpers.service";

describe("createNestedKeys", () => {
	test("creates the full path when missing", () => {
		const obj: any = {};
		createNestedKeys(obj, ["a", "b", "$", "value"], 5);
		expect(obj).toEqual({ a: { b: { $: { value: 5 } } } });
	});

	test("does not overwrite an existing leaf", () => {
		const obj: any = { a: { $: { value: "keep" } } };
		createNestedKeys(obj, ["a", "$", "value"], "new");
		expect(obj.a.$.value).toBe("keep");
	});

	test("keeps existing siblings", () => {
		const obj: any = { a: { other: 1 } };
		createNestedKeys(obj, ["a", "b"], 2);
		expect(obj).toEqual({ a: { other: 1, b: 2 } });
	});

	test("replaces non-object intermediate values", () => {
		const obj: any = { a: "text" };
		createNestedKeys(obj, ["a", "b"], 1);
		expect(obj).toEqual({ a: { b: 1 } });
	});

	test("does nothing with empty keys", () => {
		const obj: any = { a: 1 };
		createNestedKeys(obj, [], 2);
		expect(obj).toEqual({ a: 1 });
	});
});

describe("cloneNestedKeys", () => {
	test("copies missing keys from target to source", () => {
		const source: any = { a: 1 };
		cloneNestedKeys(source, { a: 99, b: { c: 2 } });
		expect(source).toEqual({ a: 1, b: { c: 2 } });
	});

	test("recurses into nested objects without overwriting", () => {
		const source: any = { flashiness: { delta: { $: { value: "1" } } } };
		const target = {
			flashiness: {
				delta: { $: { value: "0" } },
				multiples: { $: { value: "2" } },
			},
		};
		cloneNestedKeys(source, target);
		expect(source.flashiness.delta.$.value).toBe("1");
		expect(source.flashiness.multiples.$.value).toBe("2");
	});

	test("deep-copies cloned values (no shared references)", () => {
		const target = { nested: { $: { value: "x" } } };
		const source: any = {};
		cloneNestedKeys(source, target);
		source.nested.$.value = "changed";
		expect(target.nested.$.value).toBe("x");
	});

	test("does not merge into arrays", () => {
		const source: any = { list: [1] };
		cloneNestedKeys(source, { list: { a: 1 } });
		expect(source.list).toEqual([1]);
	});

	test("ignores invalid source/target", () => {
		expect(() => cloneNestedKeys(null, { a: 1 })).not.toThrow();
		expect(() => cloneNestedKeys({}, null)).not.toThrow();
		expect(() => cloneNestedKeys([], { a: 1 })).not.toThrow();
		const source: any = { a: 1 };
		cloneNestedKeys(source, [1, 2]);
		expect(source).toEqual({ a: 1 });
	});
});
