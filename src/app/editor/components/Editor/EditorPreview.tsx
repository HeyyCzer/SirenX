import { startTransition, useEffect, useMemo } from "react";
import Light from "../Light";
import { VehicleLightsRow, VehicleLightsSpacer } from "../VehicleLights";

interface EditorPreviewProps {
	totalColumns: number;
	totalRows: number;
	currentRow: number;
	setCurrentRow: React.Dispatch<React.SetStateAction<number>>;
	bpm: number;
}

export default function EditorPreview({
	totalColumns,
	totalRows,
	currentRow,
	setCurrentRow,
	bpm,
}: EditorPreviewProps) {
	const editorColumns = useMemo(
		() => Array.from({ length: totalColumns }),
		[totalColumns],
	);

	useEffect(() => {
		const interval = setInterval(
			() => {
				startTransition(() => {
					setCurrentRow((prev) => (prev + 1) % totalRows);
				});
			},
			1000 / (bpm / 60),
		);

		return () => clearInterval(interval);
	}, [bpm, setCurrentRow, totalRows]);

	return (
		<div className="w-[inherit]">
			<div className="mb-2 flex items-center justify-center gap-x-2">
				<div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/20" />
				<h2 className="font-light text-white/40 text-xs uppercase tracking-[3px]">
					Preview
				</h2>
				<div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/20" />
			</div>
			<div className="flex gap-x-1 rounded-lg border border-white/10 bg-white/5 p-2 backdrop-blur-sm">
				{editorColumns.map((_, columnIndex) => (
					<Light
						isCurrent
						// biome-ignore lint/suspicious/noArrayIndexKey: Índices são estáveis neste contexto
						key={`light-preview-${columnIndex}`}
						disabled
						row={currentRow}
						column={columnIndex}
					/>
				))}
				{currentRow < 32 ? (
					<VehicleLightsRow row={currentRow} isCurrent disabled />
				) : (
					<VehicleLightsSpacer />
				)}
			</div>
		</div>
	);
}
