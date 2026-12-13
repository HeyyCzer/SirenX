import { json2xml } from "xml-js";
import DeltaEnum from "@/enum/direction.enum";
import { useColorStore } from "@/store/color.store";
import {
	createDefaultVehicleLights,
	defaultCarcolsLightModel,
	defaultLightModel,
	type VehicleLights,
	vehicleLightKeys,
} from "@/store/constants";
import { binaryToDecimal, decimalToBinary } from "@/utils/binary";
import { toPlainDecimal } from "@/utils/number";
import { createCustomColor } from "./color-manager.service";
import { cloneNestedKeys, createNestedKeys } from "./xml-helpers.service";

interface SirenItem {
	flashiness: {
		sequencer: { $: { value: string } };
		delta: { $: { value: string } };
		multiples: { $: { value: string } };
	};
	intensity: { $: { value: string } };
	scaleFactor: { $: { value: string } };
	color: { $: { value: string } };
}

interface SirenData {
	id: { $: { value: string } };
	name?: { _text: string };
	sirens: {
		Item: SirenItem | SirenItem[];
	};
	sequencerBpm: { $: { value: string } };
}

interface LightCell {
	color: string;
	direction: number;
	multiples: number;
	intensity: number;
	scaleFactor: number;
}

interface EditorState {
	bpm: number;
	id: string;
	name: string;
	file: any;
	lights: LightCell[][];
	vehicleLights: VehicleLights;
}

const readVehicleLights = (siren: any): VehicleLights => {
	const vehicleLights = createDefaultVehicleLights();
	for (const key of vehicleLightKeys) {
		const value = Number(siren?.[key]?.sequencer?.$?.value ?? 0);
		const binary = decimalToBinary(Number.isNaN(value) ? 0 : value);
		vehicleLights[key] = Array.from(binary, (bit) => bit === "1");
	}
	return vehicleLights;
};

/**
 * Writes the vehicle light sequencers back into the siren. Missing tags are
 * created right before <sirens> so the file keeps the usual carcols layout.
 */
const writeVehicleLights = (siren: any, vehicleLights?: VehicleLights) => {
	if (!vehicleLights) return;

	const missing = vehicleLightKeys.filter((key) => !siren[key]);
	if (missing.length > 0) {
		const entries = Object.entries(siren);
		const sirensIndex = entries.findIndex(([key]) => key === "sirens");
		const insertAt = sirensIndex === -1 ? entries.length : sirensIndex;
		entries.splice(
			insertAt,
			0,
			...missing.map((key) => [key, {}] as [string, unknown]),
		);
		for (const key of Object.keys(siren)) delete siren[key];
		Object.assign(siren, Object.fromEntries(entries));
	}

	for (const key of vehicleLightKeys) {
		const steps = vehicleLights[key] ?? [];
		const binary = Array.from({ length: 32 }, (_, row) =>
			steps[row] ? "1" : "0",
		).join("");
		createNestedKeys(siren, [key, "sequencer", "$", "value"], 0);
		siren[key].sequencer.$.value = binaryToDecimal(binary);
	}
};

export const buildSirenData = (
	sirenSelected: SirenData,
	fullFile: any,
): EditorState => {
	const sirenList = sirenSelected.sirens?.Item;
	if (!sirenList) {
		throw {
			customMessage: `The siren "${sirenSelected.name?._text ?? "NO-NAME"}" (ID: ${sirenSelected.id.$.value}) has no <sirens> section, so there are no lights to edit. Please check the file structure.`,
		};
	}

	const sirenItems = Array.isArray(sirenList) ? sirenList : [sirenList];

	const builtSirens: LightCell[][] = [];
	for (const columnIndex in sirenItems) {
		const numberIndex = Number(columnIndex);
		try {
			console.debug(`Processing siren column ${numberIndex + 1}`);

			const columnData = sirenItems[columnIndex];
			const defaultModel = defaultCarcolsLightModel;

			cloneNestedKeys(columnData, defaultModel);

			createNestedKeys(columnData, ["flashiness", "delta", "$", "value"], 0);
			createNestedKeys(
				columnData,
				["flashiness", "multiples", "$", "value"],
				0,
			);
			createNestedKeys(columnData, ["intensity", "$", "value"], 0);
			createNestedKeys(columnData, ["scaleFactor", "$", "value"], 0);
			createNestedKeys(columnData, ["color", "$", "value"], 0);

			const direction = Number(columnData.flashiness.delta.$.value);
			const multiples = Number(columnData.flashiness.multiples.$.value);
			const intensity = Number(columnData.intensity.$.value);
			const scaleFactor = Number(columnData.scaleFactor.$.value);

			const carcolsColor = columnData.color.$.value;
			let color = null;

			const Colors = useColorStore.getState().colors;
			for (const [colorName, colorData] of Object.entries(Colors)) {
				if (colorData.carcols.color === carcolsColor) {
					color = colorName;
					break;
				}
			}

			if (!color) {
				const colorId = createCustomColor(carcolsColor);
				color = colorId;
			}

			const binarySequence = decimalToBinary(
				Number(columnData.flashiness.sequencer.$.value),
			);
			for (let row = 0; row < binarySequence.length; row++) {
				const active = binarySequence[row] === "1";
				if (!builtSirens[row]) {
					builtSirens[row] = [];
				}

				builtSirens[row][columnIndex] = {
					color: active ? color : "none",
					direction,
					multiples,
					intensity,
					scaleFactor,
				};
			}
		} catch (err) {
			console.warn("Error processing siren column:", numberIndex + 1, err);
			throw {
				customMessage: `Error processing siren column ${numberIndex + 1}. Please check the file structure.`,
			};
		}
	}

	return {
		bpm: Number(sirenSelected.sequencerBpm.$.value),
		id: sirenSelected.id.$.value,
		name: sirenSelected.name?._text ?? "SirenX-GeneratedCarcols",
		file: fullFile,
		lights: builtSirens,
		vehicleLights: readVehicleLights(sirenSelected),
	};
};

export const exportSirenData = (editor: any, settings: any): [string, any] => {
	const fullFile = JSON.parse(JSON.stringify(editor.uploadedFile));

	const lights = editor.lights;

	let siren = fullFile?.CVehicleModelInfoVarGlobal?.Sirens.Item;
	if (Array.isArray(siren)) {
		siren = siren.find((siren: any) => siren.id.$.value === editor.sirenId);
	}

	siren.id.$.value = editor.newSirenId;
	if (!siren.name) {
		siren.name = {};
	}
	siren.name._text = editor.newSirenName;
	if (!siren.sequencerBpm?.$) {
		if (!siren.sequencerBpm) {
			siren.sequencerBpm = {};
		}
		siren.sequencerBpm.$ = {};
	}
	siren.sequencerBpm.$.value = editor.bpm;

	writeVehicleLights(siren, editor.vehicleLights);

	// A single <Item> inside <sirens> is parsed as an object, not an array.
	const sirenItems = siren.sirens?.Item;
	siren.sirens = {
		...siren.sirens,
		Item: Array.isArray(sirenItems) ? sirenItems : sirenItems ? [sirenItems] : [],
	};

	const Colors = useColorStore.getState().colors;

	const sequencer: Record<number, string> = {};
	for (let rowIndex = 0; rowIndex < 32; rowIndex++) {
		let row = lights[rowIndex];
		if (!row) row = [];

		for (
			let columnIndex = 0;
			columnIndex < settings.totalColumns;
			columnIndex++
		) {
			let light = row[columnIndex];
			if (!siren.sirens.Item[columnIndex]) {
				siren.sirens.Item[columnIndex] = structuredClone(
					defaultCarcolsLightModel,
				);
			}

			const columnData = siren.sirens.Item[columnIndex];
			siren.sirens.Item[columnIndex] = {
				_comment: ` Siren ${columnIndex + 1} `,
				...columnData,
			};

			if (!light) {
				row[columnIndex] = defaultLightModel;
				light = row[columnIndex];
			}

			if (!sequencer[columnIndex]) sequencer[columnIndex] = "";

			sequencer[columnIndex] += light?.color !== "none" ? "1" : "0";
			if (light?.color === "none" && sequencer[columnIndex].includes("1"))
				continue;

			// createNestedKeys(
			// 	columnData,
			// 	["rotation", "delta", "$", "value"],
			// 	-1,
			// 	`@column${columnIndex + 1}`
			// );
			createNestedKeys(
				columnData,
				["flashiness", "delta", "$", "value"],
				-1,
				`@column${columnIndex + 1}`,
			);
			createNestedKeys(
				columnData,
				["flashiness", "multiples", "$", "value"],
				-1,
				`@column${columnIndex + 1}`,
			);
			createNestedKeys(
				columnData,
				["intensity", "$", "value"],
				-1,
				`@column${columnIndex + 1}`,
			);
			createNestedKeys(
				columnData,
				["scaleFactor", "$", "value"],
				-1,
				`@column${columnIndex + 1}`,
			);
			createNestedKeys(
				columnData,
				["color", "$", "value"],
				-1,
				`@column${columnIndex + 1}`,
			);

			// columnData.rotation.delta.$.value = light.direction ?? DeltaEnum.FRONT.delta;
			columnData.flashiness.delta.$.value = toPlainDecimal(
				light.direction ?? DeltaEnum.FRONT.delta,
			);
			columnData.flashiness.multiples.$.value = toPlainDecimal(light.multiples);
			columnData.intensity.$.value = toPlainDecimal(light.intensity);
			columnData.scaleFactor.$.value = toPlainDecimal(light.scaleFactor);

			const color = Colors[light.color];
			columnData.color.$.value = color.carcols.color;
		}
	}

	for (const [index, sequence] of Object.entries(sequencer)) {
		siren.sirens.Item[index].flashiness.sequencer.$.value =
			binaryToDecimal(sequence);
	}

	return [
		json2xml(fullFile, { compact: true, attributesKey: "$", spaces: 2 }),
		fullFile,
	];
};
