import { beforeEach, describe, expect, test } from "bun:test";
import { defaultLightModel } from "@/store/constants";
import { useEditorStore } from "@/store/editor.store";

const initialState = useEditorStore.getState();
const store = () => useEditorStore.getState();

describe("editor store", () => {
	beforeEach(() => {
		useEditorStore.setState(initialState, true);
	});

	test("starts with a 32x20 empty grid", () => {
		const { lights, bpm, sirenId, selectedColor } = store();
		expect(Object.keys(lights)).toHaveLength(32);
		expect(Object.keys(lights[0])).toHaveLength(20);
		expect(lights[31][19]).toEqual(defaultLightModel);
		expect(bpm).toBe(600);
		expect(sirenId).toBeNull();
		expect(selectedColor).toBe("red");
	});

	test("setUploadData stores id, name and file", () => {
		const file = { a: 1 };
		store().setUploadData({ id: "9", name: "n", file });
		expect(store().sirenId).toBe("9");
		expect(store().sirenName).toBe("n");
		expect(store().uploadedFile).toBe(file);
	});

	test("setCurrentBpm and setSelectedColor", () => {
		store().setCurrentBpm(123);
		store().setSelectedColor("blue");
		expect(store().bpm).toBe(123);
		expect(store().selectedColor).toBe("blue");
	});

	test("updateLight changes only the target cell color", () => {
		store().updateLight({ row: 2, column: 3, color: "blue", isOneColorPerColumn: false });
		expect(store().lights[2][3]).toEqual({ ...defaultLightModel, color: "blue" });
		expect(store().lights[2][4].color).toBe("none");
		expect(store().lights[3][3].color).toBe("none");
	});

	test("updateLight creates missing rows and cells", () => {
		store().updateLight({ row: 40, column: 25, color: "red", isOneColorPerColumn: false });
		expect(store().lights[40][25]).toEqual({ ...defaultLightModel, color: "red" });
	});

	test("one color per column recolors other active cells in the column", () => {
		store().updateLight({ row: 0, column: 0, color: "red", isOneColorPerColumn: false });
		store().updateLight({ row: 5, column: 0, color: "red", isOneColorPerColumn: false });
		store().updateLight({ row: 0, column: 1, color: "red", isOneColorPerColumn: false });

		store().updateLight({ row: 10, column: 0, color: "blue", isOneColorPerColumn: true });

		expect(store().lights[0][0].color).toBe("blue");
		expect(store().lights[5][0].color).toBe("blue");
		expect(store().lights[10][0].color).toBe("blue");
		expect(store().lights[1][0].color).toBe("none"); // inactive cells stay inactive
		expect(store().lights[0][1].color).toBe("red"); // other columns untouched
	});

	test("one color per column does not spread 'none'", () => {
		store().updateLight({ row: 0, column: 0, color: "red", isOneColorPerColumn: true });
		store().updateLight({ row: 1, column: 0, color: "red", isOneColorPerColumn: true });
		store().updateLight({ row: 0, column: 0, color: "none", isOneColorPerColumn: true });
		expect(store().lights[0][0].color).toBe("none");
		expect(store().lights[1][0].color).toBe("red");
	});

	test("updateLight keeps other properties of the cell", () => {
		store().updateLights({
			0: { 0: { ...defaultLightModel, intensity: 9, multiples: 4 } },
		});
		store().updateLight({ row: 0, column: 0, color: "green", isOneColorPerColumn: false });
		expect(store().lights[0][0]).toMatchObject({ color: "green", intensity: 9, multiples: 4 });
	});

	test("updateLights replaces the grid", () => {
		const lights = { 0: { 0: { ...defaultLightModel, color: "red" } } };
		store().updateLights(lights);
		expect(store().lights).toBe(lights);
	});

	test("setVehicleLight toggles one step of one light", () => {
		store().setVehicleLight({ key: "leftTailLight", row: 4, active: true });
		const { vehicleLights } = store();
		expect(vehicleLights.leftTailLight[4]).toBe(true);
		expect(vehicleLights.leftTailLight.filter(Boolean)).toHaveLength(1);
		expect(vehicleLights.rightTailLight.some(Boolean)).toBe(false);

		store().setVehicleLight({ key: "leftTailLight", row: 4, active: false });
		expect(store().vehicleLights.leftTailLight[4]).toBe(false);
	});
});
