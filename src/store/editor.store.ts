import { create } from "zustand";
import { persist } from "zustand/middleware";
import DefaultCarcols from "@/assets/default_carcols.json" with {
	type: "json",
};
import { createCustomColor } from "@/services/color-manager.service";
import {
	createDefaultVehicleLights,
	defaultLightModel,
	STORE_KEY,
	type VehicleLightKey,
	type VehicleLights,
} from "./constants";

interface EditorState {
	sirenId: string | null;
	sirenName: string;
	uploadedFile: any;
	selectedColor: string;
	bpm: number;
	lights: {
		[key: number]: {
			[key: number]: {
				color: string;
				direction: number;
				multiples: number;
				intensity: number;
				scaleFactor: number;
			};
		};
	};
	vehicleLights: VehicleLights;

	setUploadData: (data: { id: string; name: string; file: any }) => void;
	setCurrentBpm: (bpm: number) => void;
	setSelectedColor: (color: string) => void;
	updateLight: (data: {
		row: number;
		column: number;
		color: string;
		isOneColorPerColumn: boolean;
	}) => void;
	updateLights: (lights: EditorState["lights"]) => void;
	setVehicleLight: (data: {
		key: VehicleLightKey;
		row: number;
		active: boolean;
	}) => void;
	updateVehicleLights: (vehicleLights: VehicleLights) => void;
}

export const useEditorStore = create<EditorState>()(
	persist(
		(set) => ({
			sirenId: null,
			sirenName: "SirenX-GeneratedCarcols",
			uploadedFile: DefaultCarcols,
			selectedColor: "red",
			bpm: 600,
			lights: Object.fromEntries(
				Array.from({ length: 32 }, (_, i) => [
					i,
					Object.fromEntries(
						Array.from({ length: 20 }, (_, j) => [j, defaultLightModel]),
					),
				]),
			),
			vehicleLights: createDefaultVehicleLights(),

			// Actions
			setUploadData: ({ id, name, file }) =>
				set({ sirenId: id, sirenName: name, uploadedFile: file }),

			setCurrentBpm: (bpm) => set({ bpm }),

			setSelectedColor: (color) => set({ selectedColor: color }),

			updateLight: ({ row, column, color, isOneColorPerColumn }) =>
				set((state) => {
					const newLights = { ...state.lights } as EditorState["lights"];

					if (!newLights[row]) {
						newLights[row] = [];
					}

					if (!newLights[row][column]) {
						newLights[row][column] = defaultLightModel;
					}

					if (isOneColorPerColumn) {
						for (const rowKey of Object.keys(newLights)) {
							const currentRow = newLights[Number(rowKey)];
							if (
								currentRow[column]?.color &&
								currentRow[column]?.color !== color &&
								color !== "none" &&
								currentRow[column]?.color !== "none"
							) {
								currentRow[column] = {
									...currentRow[column],
									color: color,
								};
							}
						}
					}

					newLights[row][column] = {
						...newLights[row][column],
						color: color,
					};

					return { lights: newLights };
				}),

			updateLights: (lights) => set({ lights }),

			setVehicleLight: ({ key, row, active }) =>
				set((state) => {
					const current =
						state.vehicleLights?.[key] ?? createDefaultVehicleLights()[key];
					if (current[row] === active) return state;

					const next = [...current];
					next[row] = active;
					return {
						vehicleLights: {
							...createDefaultVehicleLights(),
							...state.vehicleLights,
							[key]: next,
						},
					};
				}),

			updateVehicleLights: (vehicleLights) => set({ vehicleLights }),
		}),
		{
			name: `${STORE_KEY}editor`,
			onRehydrateStorage: () => {
				// After rehydration, ensure custom colors are registered
				const data = localStorage.getItem(`${STORE_KEY}editor`);
				if (data) {
					const preloadedEditor = JSON.parse(data);
					if (preloadedEditor) {
						for (const row of Object.values(preloadedEditor.lights ?? {})) {
							for (const item of Object.values(row ?? {})) {
								if (item?.color?.startsWith("CUSTOM_")) {
									createCustomColor(
										item.color.replace("CUSTOM_", ""),
									);
								}
							}
						}
					}
				}
			}
		},
	),
);
