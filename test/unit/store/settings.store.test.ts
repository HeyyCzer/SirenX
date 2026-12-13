import { beforeEach, describe, expect, test } from "bun:test";
import { defaultSettingsValues } from "@/config/settings.config";
import { useSettingsStore } from "@/store/settings.store";

const store = () => useSettingsStore.getState();

describe("settings store", () => {
	beforeEach(() => {
		useSettingsStore.setState({ settings: { ...defaultSettingsValues } });
	});

	test("starts with default values", () => {
		expect(store().settings).toEqual({
			separatorsVisible: true,
			oneColorPerColumn: true,
			totalColumns: 20,
			totalRows: 32,
		});
	});

	test("checkbox settings toggle from the current string value", () => {
		store().updateSettings({ key: "separatorsVisible", value: "true" });
		expect(store().settings.separatorsVisible).toBe(false);
		store().updateSettings({ key: "separatorsVisible", value: "false" });
		expect(store().settings.separatorsVisible).toBe(true);
	});

	test("number settings are coerced to numbers", () => {
		store().updateSettings({ key: "totalColumns", value: "32" });
		expect(store().settings.totalColumns).toBe(32);
		store().updateSettings({ key: "totalRows", value: 16 });
		expect(store().settings.totalRows).toBe(16);
	});

	test("unknown keys are ignored", () => {
		const before = store().settings;
		store().updateSettings({ key: "doesNotExist", value: 1 });
		expect(store().settings).toBe(before);
	});
});
