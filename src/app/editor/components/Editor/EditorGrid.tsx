import { Suspense, useEffect, useMemo } from "react";
import { twMerge } from "tailwind-merge";
import { useShallow } from "zustand/react/shallow";
import { createCustomColor } from "@/services/color-manager.service";
import { useEditorStore } from "@/store/editor.store";
import ColumnSettingsDropdown from "../ColumnSettingsDropdown";
import LightGroup from "../Light/LightGroup";
import {
	VehicleLightsHeader,
	VehicleLightsRow,
	VehicleLightsSpacer,
} from "../VehicleLights";

/** Vehicle light sequencers are always 32 bits long. */
const VEHICLE_LIGHT_STEPS = 32;

interface EditorGridProps {
	totalColumns: number;
	totalRows: number;
	currentRow: number;
}

export default function EditorGrid({
	totalColumns,
	totalRows,
	currentRow,
}: EditorGridProps) {
	const editorColumns = useMemo(
		() => Array.from({ length: totalColumns }),
		[totalColumns],
	);

	const editorRows = useMemo(
		() => Array.from({ length: totalRows }),
		[totalRows],
	);

	const lightRows = useEditorStore(useShallow((state) => state.lights));
	useEffect(() => {
		if (!lightRows || Object.keys(lightRows).length === 0) return;

		for (const row of Object.values(lightRows)) {
			for (const light of Object.values(row)) {
				if (!light?.color.includes("CUSTOM_")) continue;

				createCustomColor(light.color.replace("CUSTOM_", ""));
			}
		}
	}, [lightRows]);

	return (
		<div className="w-[inherit] rounded-xl border border-white/10 bg-white/5 p-2 backdrop-blur-sm">
			<div className="flex w-[inherit] gap-x-1 rounded-lg px-1">
				<div className="flex flex-1 justify-around gap-x-1">
					{editorColumns.map((_, columnIndex) => (
						<ColumnSettingsDropdown
							// biome-ignore lint/suspicious/noArrayIndexKey: indexes are stable in this context
							key={`column-settings-${columnIndex}`}
							columnIndex={columnIndex}
						/>
					))}
				</div>
				<VehicleLightsHeader />
			</div>

			{editorRows.map((_, rowIndex) => (
				<div
					id={`light-row-${rowIndex}`}
					className={twMerge(
						"light-row",
						"flex w-[inherit] gap-x-1 rounded-lg px-1",
						rowIndex === currentRow && "bg-white/10",
					)}
					// biome-ignore lint/suspicious/noArrayIndexKey: indexes are stable in this context
					key={`light-row-${rowIndex}`}
				>
					<Suspense
						fallback={
							<div className="h-5 w-full animate-pulse bg-slate-800/30" />
						}
					>
						<LightGroup
							rowIndex={rowIndex}
							columns={editorColumns}
							currentRow={currentRow}
						/>
					</Suspense>
					{rowIndex < VEHICLE_LIGHT_STEPS ? (
						<VehicleLightsRow
							row={rowIndex}
							isCurrent={rowIndex === currentRow}
						/>
					) : (
						<VehicleLightsSpacer />
					)}
				</div>
			))}
		</div>
	);
}
