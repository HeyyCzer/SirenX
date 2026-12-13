import { beforeEach, describe, expect, test } from "bun:test";
import { xml2json } from "xml-js";
import DeltaEnum from "@/enum/direction.enum";
import {
	buildSirenData,
	exportSirenData,
} from "@/services/siren-transformer.service";
import { useColorStore } from "@/store/color.store";
import {
	createDefaultVehicleLights,
	defaultCarcolsLightModel,
	defaultLightModel,
	vehicleLightKeys,
} from "@/store/constants";
import { decimalToBinary } from "@/utils/binary";
import { readAsset, resetColorStore } from "../helpers";

const parseXml = (xml: string) =>
	JSON.parse(xml2json(xml, { compact: true, attributesKey: "$" }));

const getSirens = (json: any) => {
	const item = json.CVehicleModelInfoVarGlobal.Sirens.Item;
	return Array.isArray(item) ? item : [item];
};

const makeItem = (overrides: {
	sequencer?: string;
	delta?: string;
	multiples?: string;
	intensity?: string;
	scaleFactor?: string;
	color?: string;
}) => {
	const item = structuredClone(defaultCarcolsLightModel);
	if (overrides.sequencer) item.flashiness.sequencer.$.value = overrides.sequencer;
	if (overrides.delta) item.flashiness.delta.$.value = overrides.delta;
	if (overrides.multiples) item.flashiness.multiples.$.value = overrides.multiples;
	if (overrides.intensity) item.intensity.$.value = overrides.intensity;
	if (overrides.scaleFactor) item.scaleFactor.$.value = overrides.scaleFactor;
	if (overrides.color) item.color.$.value = overrides.color;
	return item;
};

const makeFile = (sirenItems: unknown, extra: Record<string, unknown> = {}) => ({
	_declaration: { $: { version: "1.0", encoding: "UTF-8" } },
	CVehicleModelInfoVarGlobal: {
		Sirens: {
			Item: {
				id: { $: { value: "100" } },
				name: { _text: "original" },
				sequencerBpm: { $: { value: "300" } },
				sirens: { Item: sirenItems },
				...extra,
			},
		},
	},
});

/** Builds an editor lights grid (32 rows) from a per-column factory. */
const makeLights = (
	columns: number,
	cell: (row: number, column: number) => Partial<typeof defaultLightModel>,
) => {
	const lights: Record<number, Record<number, typeof defaultLightModel>> = {};
	for (let row = 0; row < 32; row++) {
		lights[row] = {};
		for (let column = 0; column < columns; column++) {
			lights[row][column] = { ...defaultLightModel, ...cell(row, column) };
		}
	}
	return lights;
};

const makeEditor = (file: any, lights: any, extra: Record<string, unknown> = {}) => ({
	uploadedFile: file,
	lights,
	sirenId: "100",
	newSirenId: "200",
	newSirenName: "exported",
	bpm: 450,
	...extra,
});

beforeEach(resetColorStore);

describe("buildSirenData", () => {
	test("reads id, name, bpm and keeps the full file", () => {
		const file = makeFile([makeItem({})]);
		const siren = file.CVehicleModelInfoVarGlobal.Sirens.Item as any;
		const result = buildSirenData(siren, file);

		expect(result.id).toBe("100");
		expect(result.name).toBe("original");
		expect(result.bpm).toBe(300);
		expect(result.file).toBe(file);
	});

	test("falls back to a default name", () => {
		const file = makeFile([makeItem({})]);
		const siren = file.CVehicleModelInfoVarGlobal.Sirens.Item as any;
		delete siren.name;
		expect(buildSirenData(siren, file).name).toBe("SirenX-GeneratedCarcols");
	});

	test("expands the sequencer into 32 rows per column", () => {
		const file = makeFile([
			makeItem({ sequencer: "2863311530", color: "0xFFFF0000" }), // 1010...
			makeItem({ sequencer: "1431655765", color: "0xFF0000FF" }), // 0101...
		]);
		const result = buildSirenData(
			file.CVehicleModelInfoVarGlobal.Sirens.Item as any,
			file,
		);

		expect(result.lights).toHaveLength(32);
		for (let row = 0; row < 32; row++) {
			const even = row % 2 === 0;
			expect(result.lights[row][0].color).toBe(even ? "red" : "none");
			expect(result.lights[row][1].color).toBe(even ? "none" : "blue");
		}
	});

	test("parses numeric properties for each cell", () => {
		const file = makeFile([
			makeItem({
				sequencer: "4294967295",
				delta: "-1.57079633",
				multiples: "3",
				intensity: "2.50000000",
				scaleFactor: "10",
				color: "0xFFFFFFFF",
			}),
		]);
		const result = buildSirenData(
			file.CVehicleModelInfoVarGlobal.Sirens.Item as any,
			file,
		);

		expect(result.lights[5][0]).toEqual({
			color: "white",
			direction: DeltaEnum.RIGHT.delta,
			multiples: 3,
			intensity: 2.5,
			scaleFactor: 10,
		});
	});

	test("accepts a single siren item (non-array)", () => {
		const file = makeFile(makeItem({ sequencer: "4294967295", color: "0xFFFF0000" }));
		const result = buildSirenData(
			file.CVehicleModelInfoVarGlobal.Sirens.Item as any,
			file,
		);
		expect(result.lights[0]).toHaveLength(1);
		expect(result.lights[31][0].color).toBe("red");
	});

	test("creates custom colors for unknown carcols colors", () => {
		const file = makeFile([makeItem({ sequencer: "4294967295", color: "0xFF00B5FF" })]);
		const result = buildSirenData(
			file.CVehicleModelInfoVarGlobal.Sirens.Item as any,
			file,
		);
		expect(result.lights[0][0].color).toBe("CUSTOM_0xFF00B5FF");
		expect(useColorStore.getState().colors.CUSTOM_0xFF00B5FF).toBeDefined();
	});

	test("fills missing siren keys from the default model", () => {
		const item: any = {
			flashiness: { sequencer: { $: { value: "4294967295" } } },
			color: { $: { value: "0xFFFF0000" } },
		};
		const file = makeFile([item]);
		const result = buildSirenData(
			file.CVehicleModelInfoVarGlobal.Sirens.Item as any,
			file,
		);

		expect(result.lights[0][0]).toEqual({
			color: "red",
			direction: Number(defaultCarcolsLightModel.flashiness.delta.$.value),
			multiples: Number(defaultCarcolsLightModel.flashiness.multiples.$.value),
			intensity: Number(defaultCarcolsLightModel.intensity.$.value),
			scaleFactor: Number(defaultCarcolsLightModel.scaleFactor.$.value),
		});
		expect(item.corona).toEqual(defaultCarcolsLightModel.corona);
	});

	test("does not mutate the default carcols model", () => {
		const snapshot = structuredClone(defaultCarcolsLightModel);
		const item: any = { flashiness: { sequencer: { $: { value: "1" } } } };
		const file = makeFile([item]);
		buildSirenData(file.CVehicleModelInfoVarGlobal.Sirens.Item as any, file);
		item.corona.intensity.$.value = "999";
		expect(defaultCarcolsLightModel).toEqual(snapshot);
	});

	test.each([
		["missing", undefined],
		["empty", {}],
	])("throws a friendly error when <sirens> is %s", (_, sirens) => {
		const file: any = makeFile([]);
		const siren = file.CVehicleModelInfoVarGlobal.Sirens.Item;
		if (sirens === undefined) delete siren.sirens;
		else siren.sirens = sirens;

		expect(() => buildSirenData(siren, file)).toThrow(
			expect.objectContaining({
				customMessage: expect.stringContaining(
					'"original" (ID: 100) has no <sirens> section',
				),
			}),
		);
	});

	test("throws a friendly error for malformed columns", () => {
		const file = makeFile([makeItem({}), null]);
		expect(() =>
			buildSirenData(file.CVehicleModelInfoVarGlobal.Sirens.Item as any, file),
		).toThrow(
			expect.objectContaining({
				customMessage: expect.stringContaining("siren column 2"),
			}),
		);
	});

	test("reads the example asset file", () => {
		const json = parseXml(readAsset("carcols.meta"));
		const [first, second] = getSirens(json);

		const result = buildSirenData(first, json);
		expect(result.id).toBe("9432");
		expect(result.name).toBe("ambulancekitwrs");
		expect(result.bpm).toBe(200);
		expect(result.lights[0]).toHaveLength(first.sirens.Item.length);
		// siren1: sequencer 1431655765 (0101...), red, multiples 3, scaleFactor 100
		expect(result.lights[0][0].color).toBe("none");
		expect(result.lights[1][0]).toMatchObject({
			color: "red",
			multiples: 3,
			intensity: 1,
			scaleFactor: 100,
			direction: 3.141593,
		});

		expect(buildSirenData(second, json).id).toBe("2458");
	});
});

describe("exportSirenData", () => {
	const settings = { totalColumns: 2 };

	test("updates id, name and bpm", () => {
		const file = makeFile([makeItem({}), makeItem({})]);
		const [, json] = exportSirenData(
			makeEditor(file, makeLights(2, () => ({ color: "red" }))),
			settings,
		);
		const siren = json.CVehicleModelInfoVarGlobal.Sirens.Item;
		expect(siren.id.$.value).toBe("200");
		expect(siren.name._text).toBe("exported");
		expect(siren.sequencerBpm.$.value).toBe(450);
	});

	test("creates name and sequencerBpm when missing", () => {
		const file: any = makeFile([makeItem({}), makeItem({})]);
		delete file.CVehicleModelInfoVarGlobal.Sirens.Item.name;
		delete file.CVehicleModelInfoVarGlobal.Sirens.Item.sequencerBpm;
		const [xml] = exportSirenData(
			makeEditor(file, makeLights(2, () => ({ color: "red" }))),
			settings,
		);
		expect(xml).toContain("<name>exported</name>");
		expect(xml).toContain('<sequencerBpm value="450"/>');
	});

	test("does not mutate the uploaded file", () => {
		const file = makeFile([makeItem({}), makeItem({})]);
		const snapshot = structuredClone(file);
		exportSirenData(makeEditor(file, makeLights(2, () => ({ color: "red" }))), settings);
		expect(file).toEqual(snapshot);
	});

	test("encodes the sequencer from active cells", () => {
		const file = makeFile([makeItem({}), makeItem({})]);
		const lights = makeLights(2, (row, column) => ({
			color: (row + column) % 2 === 0 ? "red" : "none",
		}));
		const [, json] = exportSirenData(makeEditor(file, lights), settings);
		const items = json.CVehicleModelInfoVarGlobal.Sirens.Item.sirens.Item;
		expect(decimalToBinary(items[0].flashiness.sequencer.$.value)).toBe(
			"10".repeat(16),
		);
		expect(decimalToBinary(items[1].flashiness.sequencer.$.value)).toBe(
			"01".repeat(16),
		);
	});

	test("writes color and properties from the first active cell", () => {
		const file = makeFile([makeItem({}), makeItem({})]);
		const lights = makeLights(2, (row, column) =>
			column === 0
				? { color: "blue", intensity: 7, multiples: 4, scaleFactor: 10, direction: DeltaEnum.LEFT.delta }
				: row === 3
					? { color: "amber", intensity: 2 }
					: { color: "none", intensity: 99 },
		);
		const [, json] = exportSirenData(makeEditor(file, lights), settings);
		const [first, second] = json.CVehicleModelInfoVarGlobal.Sirens.Item.sirens.Item;

		expect(first.color.$.value).toBe("0xFF0000FF");
		expect(first.intensity.$.value).toBe("7");
		expect(first.flashiness.multiples.$.value).toBe("4");
		expect(first.scaleFactor.$.value).toBe("10");
		expect(first.flashiness.delta.$.value).toBe(String(DeltaEnum.LEFT.delta));

		expect(second.color.$.value).toBe("0xFFFFBF00");
		expect(second.intensity.$.value).toBe("2");
	});

	test("never writes scientific notation to the XML", () => {
		const file = makeFile([makeItem({}), makeItem({})]);
		const lights = makeLights(2, () => ({
			color: "red",
			intensity: 1e-7,
			multiples: 1,
			scaleFactor: 1e21,
			direction: -2.5e-8,
		}));
		const [xml, json] = exportSirenData(makeEditor(file, lights), settings);
		const item = json.CVehicleModelInfoVarGlobal.Sirens.Item.sirens.Item[0];

		expect(item.intensity.$.value).toBe("0.0000001");
		expect(item.scaleFactor.$.value).toBe("1000000000000000000000");
		expect(item.flashiness.delta.$.value).toBe("-0.000000025");
		expect(xml).not.toMatch(/value="-?[\d.]+e[+-]?\d+"/i);
	});

	test("uses FRONT direction when the cell has none", () => {
		const file = makeFile([makeItem({ delta: "3.14" }), makeItem({})]);
		const lights = makeLights(2, () => ({ color: "red", direction: undefined as any }));
		const [, json] = exportSirenData(makeEditor(file, lights), settings);
		expect(
			json.CVehicleModelInfoVarGlobal.Sirens.Item.sirens.Item[0].flashiness.delta.$.value,
		).toBe("0");
	});

	test("selects the matching siren when the file has several", () => {
		const file: any = makeFile([makeItem({}), makeItem({})]);
		const other = structuredClone(file.CVehicleModelInfoVarGlobal.Sirens.Item);
		other.id.$.value = "555";
		file.CVehicleModelInfoVarGlobal.Sirens.Item = [
			file.CVehicleModelInfoVarGlobal.Sirens.Item,
			other,
		];

		const [, json] = exportSirenData(
			makeEditor(file, makeLights(2, () => ({ color: "red" })), { sirenId: "555" }),
			settings,
		);
		const [untouched, edited] = json.CVehicleModelInfoVarGlobal.Sirens.Item;
		expect(untouched.id.$.value).toBe("100");
		expect(untouched.name._text).toBe("original");
		expect(edited.id.$.value).toBe("200");
		expect(edited.name._text).toBe("exported");
	});

	test("adds columns when the editor has more than the file", () => {
		const file = makeFile([makeItem({})]);
		const [, json] = exportSirenData(
			makeEditor(file, makeLights(3, () => ({ color: "red" }))),
			{ totalColumns: 3 },
		);
		const items = json.CVehicleModelInfoVarGlobal.Sirens.Item.sirens.Item;
		expect(items).toHaveLength(3);
		for (const item of items) {
			expect(item.flashiness.sequencer.$.value).toBe(4294967295);
			expect(item.corona).toBeDefined();
		}
	});

	test("labels each column with a comment", () => {
		const file = makeFile([makeItem({}), makeItem({})]);
		const [xml] = exportSirenData(
			makeEditor(file, makeLights(2, () => ({ color: "red" }))),
			settings,
		);
		expect(xml).toContain("<!-- Siren 1 -->");
		expect(xml).toContain("<!-- Siren 2 -->");
	});

	test("fills missing rows/cells with the default (inactive) light", () => {
		const file = makeFile([makeItem({}), makeItem({})]);
		const lights = { 0: { 0: { ...defaultLightModel, color: "red" } } };
		const [, json] = exportSirenData(makeEditor(file, lights), settings);
		const items = json.CVehicleModelInfoVarGlobal.Sirens.Item.sirens.Item;
		expect(decimalToBinary(items[0].flashiness.sequencer.$.value)).toBe(
			`1${"0".repeat(31)}`,
		);
		expect(items[1].flashiness.sequencer.$.value).toBe(0);
	});

	test("added columns keep their own values", () => {
		const file = makeFile([]);
		const lights = makeLights(2, (_, column) =>
			column === 0 ? { color: "red", intensity: 5 } : { color: "blue", intensity: 9 },
		);
		const [, json] = exportSirenData(makeEditor(file, lights), settings);
		const [first, second] = json.CVehicleModelInfoVarGlobal.Sirens.Item.sirens.Item;
		expect(first.color.$.value).toBe("0xFFFF0000");
		expect(first.intensity.$.value).toBe("5");
		expect(second.color.$.value).toBe("0xFF0000FF");
	});

	test("does not mutate the default carcols model", () => {
		const snapshot = structuredClone(defaultCarcolsLightModel);
		exportSirenData(
			makeEditor(makeFile([]), makeLights(1, () => ({ color: "red", intensity: 42 }))),
			{ totalColumns: 1 },
		);
		expect(defaultCarcolsLightModel).toEqual(snapshot);
	});

	test("exports a siren that originally had a single column", () => {
		const file = makeFile(makeItem({ color: "0xFFFF0000" }));
		const [, json] = exportSirenData(
			makeEditor(file, makeLights(2, () => ({ color: "red" }))),
			settings,
		);
		const items = json.CVehicleModelInfoVarGlobal.Sirens.Item.sirens.Item;
		expect(Array.isArray(items)).toBe(true);
		expect(items).toHaveLength(2);
	});
});

describe("import/export round trip", () => {
	test.each(["carcols.meta", "carcols-custom-colors.meta"])(
		"%s preserves the siren pattern",
		(asset) => {
			const json = parseXml(readAsset(asset));
			const originalSiren = structuredClone(getSirens(json)[0]);
			const originalItems = originalSiren.sirens.Item;

			const built = buildSirenData(getSirens(json)[0], json);
			const [xml] = exportSirenData(
				makeEditor(json, built.lights, {
					sirenId: built.id,
					newSirenId: built.id,
					newSirenName: built.name,
					bpm: built.bpm,
				}),
				{ totalColumns: originalItems.length },
			);

			const exported = getSirens(parseXml(xml))[0];
			expect(exported.id.$.value).toBe(originalSiren.id.$.value);
			expect(exported.sequencerBpm.$.value).toBe(originalSiren.sequencerBpm.$.value);
			expect(exported.sirens.Item).toHaveLength(originalItems.length);

			exported.sirens.Item.forEach((item: any, index: number) => {
				const original = originalItems[index];
				const sequencer = Number(original.flashiness.sequencer.$.value);
				expect(Number(item.flashiness.sequencer.$.value)).toBe(sequencer);
				if (sequencer === 0) return; // inactive columns get default values
				expect(item.color.$.value).toBe(original.color.$.value);
				expect(Number(item.intensity.$.value)).toBe(Number(original.intensity.$.value));
				expect(Number(item.scaleFactor.$.value)).toBe(Number(original.scaleFactor.$.value));
				expect(Number(item.flashiness.multiples.$.value)).toBe(
					Number(original.flashiness.multiples.$.value),
				);
				expect(Number(item.flashiness.delta.$.value)).toBe(
					Number(original.flashiness.delta.$.value),
				);
				// untouched attributes survive
				expect(item.corona).toEqual(original.corona);
				expect(item.lightGroup).toEqual(original.lightGroup);
			});
		},
	);

	test("keeps the other sirens of the file untouched", () => {
		const json = parseXml(readAsset("carcols.meta"));
		const [first, second] = getSirens(json);
		const secondSnapshot = structuredClone(second);

		const built = buildSirenData(structuredClone(first), json);
		const [xml] = exportSirenData(
			makeEditor(json, built.lights, {
				sirenId: built.id,
				newSirenId: "1",
				newSirenName: "x",
				bpm: built.bpm,
			}),
			{ totalColumns: first.sirens.Item.length },
		);

		expect(getSirens(parseXml(xml))[1]).toEqual(secondSnapshot);
	});
});

describe("vehicle lights (head/tail)", () => {
	const settings = { totalColumns: 1 };
	const steps = (bits: string) => Array.from(bits, (bit) => bit === "1");
	const alternating = "10".repeat(16);
	const inverted = "01".repeat(16);

	test("reads head/tail sequencers into 32 steps", () => {
		const json = parseXml(readAsset("carcols.meta"));
		const [first] = getSirens(json);
		const { vehicleLights } = buildSirenData(first, json);

		// leftTail 1431655765 = 0101..., rightTail 2863311530 = 1010...
		expect(vehicleLights.leftHeadLight).toEqual(steps("0".repeat(32)));
		expect(vehicleLights.rightHeadLight).toEqual(steps("0".repeat(32)));
		expect(vehicleLights.leftTailLight).toEqual(steps(inverted));
		expect(vehicleLights.rightTailLight).toEqual(steps(alternating));
	});

	test("defaults to all-off when the tags are missing", () => {
		const file = makeFile([makeItem({})]);
		const { vehicleLights } = buildSirenData(
			file.CVehicleModelInfoVarGlobal.Sirens.Item as any,
			file,
		);
		for (const key of vehicleLightKeys) {
			expect(vehicleLights[key]).toEqual(steps("0".repeat(32)));
		}
	});

	test("writes the sequencers back on export", () => {
		const file = makeFile([makeItem({})], {
			leftHeadLight: { sequencer: { $: { value: "0" } } },
		});
		const [, json] = exportSirenData(
			makeEditor(file, makeLights(1, () => ({ color: "red" })), {
				vehicleLights: {
					leftHeadLight: steps(alternating),
					rightHeadLight: steps(inverted),
					leftTailLight: steps("1".repeat(32)),
					rightTailLight: steps("0".repeat(32)),
				},
			}),
			settings,
		);
		const siren = json.CVehicleModelInfoVarGlobal.Sirens.Item;
		expect(siren.leftHeadLight.sequencer.$.value).toBe(2863311530);
		expect(siren.rightHeadLight.sequencer.$.value).toBe(1431655765);
		expect(siren.leftTailLight.sequencer.$.value).toBe(4294967295);
		expect(siren.rightTailLight.sequencer.$.value).toBe(0);
	});

	test("creates missing tags before <sirens>", () => {
		const file = makeFile([makeItem({})]);
		const [xml, json] = exportSirenData(
			makeEditor(file, makeLights(1, () => ({ color: "red" })), {
				vehicleLights: createDefaultVehicleLights(),
			}),
			settings,
		);
		const keys = Object.keys(json.CVehicleModelInfoVarGlobal.Sirens.Item);
		expect(keys.indexOf("rightTailLight")).toBeLessThan(keys.indexOf("sirens"));
		expect(xml).toContain('<leftHeadLight>\n        <sequencer value="0"/>');
	});

	test("leaves the file untouched when the editor has no vehicle lights", () => {
		const file = makeFile([makeItem({})]);
		const [, json] = exportSirenData(
			makeEditor(file, makeLights(1, () => ({ color: "red" }))),
			settings,
		);
		expect(json.CVehicleModelInfoVarGlobal.Sirens.Item.leftHeadLight).toBeUndefined();
	});

	test("round trips the example asset", () => {
		const json = parseXml(readAsset("carcols.meta"));
		const [first] = getSirens(json);
		const imported = buildSirenData(first, json);
		const [xml] = exportSirenData(
			makeEditor(json, imported.lights, {
				sirenId: imported.id,
				vehicleLights: imported.vehicleLights,
			}),
			{ totalColumns: imported.lights[0].length },
		);
		const reimported = buildSirenData(
			getSirens(parseXml(xml)).find((s: any) => s.id.$.value === "200"),
			parseXml(xml),
		);
		expect(reimported.vehicleLights).toEqual(imported.vehicleLights);
	});
});
