import { type ReactNode, useState } from "react";
import { useEditorStore } from "@/store/editor.store";
import { useSettingsStore } from "@/store/settings.store";
import EditorGrid from "./EditorGrid";
import EditorHeader from "./EditorHeader";
import EditorPreview from "./EditorPreview";

export default function Editor({
	headerActions,
}: {
	headerActions?: ReactNode;
}) {
	const bpm = useEditorStore((state) => state.bpm);
	const totalColumns = useSettingsStore(
		(state) => state.settings.totalColumns as number,
	);
	const totalRows = useSettingsStore(
		(state) => state.settings.totalRows as number,
	);
	const [currentRow, setCurrentRow] = useState(0);

	return (
		<main className="mx-auto flex w-fit flex-col gap-y-6 overflow-x-auto">
			<EditorHeader actions={headerActions} />
			<EditorPreview
				totalColumns={totalColumns}
				totalRows={totalRows}
				currentRow={currentRow}
				setCurrentRow={setCurrentRow}
				bpm={bpm}
			/>
			<EditorGrid
				totalColumns={totalColumns}
				totalRows={totalRows}
				currentRow={currentRow}
			/>
		</main>
	);
}
