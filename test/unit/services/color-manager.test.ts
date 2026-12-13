import { beforeEach, describe, expect, test } from "bun:test";
import {
	createCustomColor,
	restoreCustomColors,
} from "@/services/color-manager.service";
import { useColorStore } from "@/store/color.store";
import { resetColorStore } from "../helpers";

const getColors = () => useColorStore.getState().colors;

describe("createCustomColor", () => {
	beforeEach(resetColorStore);

	test("registers a custom color with rgb and key", () => {
		const key = createCustomColor("0xFF00B5FF");

		expect(key).toBe("CUSTOM_0xFF00B5FF");
		const color = getColors()[key];
		expect(color.carcols.color).toBe("0xFF00B5FF");
		expect(color.css?.rgb).toEqual({ r: 0, g: 181, b: 255 });
		expect(color.toolbar.name).toBe("Custom 1");
		expect(color.editor.default).toBe(`bg-${key}`);
	});

	test("picks readable text color by brightness", () => {
		const dark = createCustomColor("0xFF101010");
		const light = createCustomColor("0xFFF0F0F0");
		expect(getColors()[dark].css?.textColor).toBe("white");
		expect(getColors()[light].css?.textColor).toBe("black");
	});

	test("is idempotent for the same carcols color", () => {
		createCustomColor("0xFF123456");
		const before = Object.keys(getColors()).length;
		expect(createCustomColor("0xFF123456")).toBe("CUSTOM_0xFF123456");
		expect(Object.keys(getColors()).length).toBe(before);
		expect(
			document.querySelectorAll('style[data-custom-color="CUSTOM_0xFF123456"]'),
		).toHaveLength(1);
	});

	test("numbers custom colors sequentially", () => {
		createCustomColor("0xFF111111");
		createCustomColor("0xFF222222");
		expect(getColors().CUSTOM_0xFF222222.toolbar.name).toBe("Custom 2");
	});

	test("sets CSS variables and injects a style tag", () => {
		createCustomColor("0xFFFF5000");
		const style = document.documentElement.style;
		const prefix = "--color-custom_0xffff5000";
		expect(style.getPropertyValue(`${prefix}-r`)).toBe("255");
		expect(style.getPropertyValue(`${prefix}-g`)).toBe("80");
		expect(style.getPropertyValue(`${prefix}-b`)).toBe("0");
		expect(style.getPropertyValue(`${prefix}-text`)).toBe("white");
		const tag = document.querySelector(
			'style[data-custom-color="CUSTOM_0xFFFF5000"]',
		);
		expect(tag?.innerHTML).toContain(".bg-CUSTOM_0xFFFF5000");
	});

	test("keeps built-in colors intact", () => {
		createCustomColor("0xFF00B5FF");
		expect(getColors().red.carcols.color).toBe("0xFFFF0000");
		expect(getColors().none.carcols.color).toBe("0x00000000");
	});

	test("appends custom colors after the built-in ones", () => {
		const builtIn = Object.keys(getColors());
		createCustomColor("0xFF00B5FF");
		createCustomColor("0xFF111111");
		expect(Object.keys(getColors())).toEqual([
			...builtIn,
			"CUSTOM_0xFF00B5FF",
			"CUSTOM_0xFF111111",
		]);
	});
});

describe("restoreCustomColors", () => {
	beforeEach(resetColorStore);

	test("recreates CSS variables and style tags from the store", () => {
		createCustomColor("0xFFAA00AA");
		document.querySelector("style[data-custom-color]")?.remove();
		document.documentElement.removeAttribute("style");

		restoreCustomColors();

		expect(
			document.querySelector('style[data-custom-color="CUSTOM_0xFFAA00AA"]'),
		).not.toBeNull();
		expect(
			document.documentElement.style.getPropertyValue(
				"--color-custom_0xffaa00aa-r",
			),
		).toBe("170");
	});

	test("does not duplicate existing style tags", () => {
		createCustomColor("0xFFAA00AA");
		restoreCustomColors();
		restoreCustomColors();
		expect(document.querySelectorAll("style[data-custom-color]")).toHaveLength(
			1,
		);
	});

	test("ignores built-in colors", () => {
		restoreCustomColors();
		expect(document.querySelectorAll("style[data-custom-color]")).toHaveLength(
			0,
		);
	});
});
