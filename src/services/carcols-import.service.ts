import * as Sentry from "@sentry/nextjs";
import { event } from "@/gtag";
import { useEditorStore } from "@/store/editor.store";
import { useSettingsStore } from "@/store/settings.store";
import { importXmlFile } from "./xml-file.service";

/** Fired on window once an import has been written to the editor store. */
export const EDITOR_IMPORTED_EVENT = "sirenx:editor-imported";

const MINIMUM_COLUMNS = 20;

/**
 * Reads a carcols.meta, lets the user pick a siren when it has several, and loads it into
 * the editor. Anything that shows the editor's state (the editor itself, the 3D preview)
 * can call this. Resolves to whether something was imported.
 */
export const importCarcolsIntoEditor = async (file: File): Promise<boolean> => {
	Sentry.addBreadcrumb({
		category: "file",
		message: "Requesting file import",
		level: "info",
	});

	const result = await importXmlFile(await file.text());
	if (!result) {
		Sentry.addBreadcrumb({
			category: "file",
			message: "The imported file is invalid",
			level: "warning",
		});
		return false;
	}

	// Another page may have written the stores since this one loaded them: start from what
	// is saved, so only the imported fields change.
	await Promise.all([
		useEditorStore.persist.rehydrate(),
		useSettingsStore.persist.rehydrate(),
	]);

	const editor = useEditorStore.getState();
	editor.updateLights(result.lights);
	editor.updateVehicleLights(result.vehicleLights);
	editor.setCurrentBpm(result.bpm);
	editor.setUploadData({ id: result.id, name: result.name, file: result.file });

	const totalColumns = Math.max(result.lights?.[0]?.length, MINIMUM_COLUMNS);
	useSettingsStore
		.getState()
		.updateSettings({ key: "totalColumns", value: totalColumns });

	event({
		action: "file_import",
		category: "editor",
		label: `${totalColumns} columns - ${result.bpm} BPM`,
	});
	Sentry.addBreadcrumb({
		category: "file",
		message: "File imported!",
		level: "info",
	});
	window.dispatchEvent(new Event(EDITOR_IMPORTED_EVENT));
	return true;
};
