"use client";

import { type ReactNode, Suspense, useEffect } from "react";
import SeparatorsContainer from "@/app/editor/components/SeparatorsContainer";
import Toolbar from "@/app/editor/components/Toolbar";
import AppTutorial from "@/app/editor/components/Tutorial";
import MainLayout from "@/components/MainLayout";
import MeshGradient from "@/components/MeshGradient";
import { useOneColorPerColumn, usePreventContextMenu } from "@/hooks/useEditor";
import { restoreCustomColors } from "@/services/color-manager.service";
import { loadBuyMeCoffeeWidget } from "@/utils/donations";
import Editor from "./components/Editor";

interface EditorViewProps {
	/** Extra links shown in the editor header, after "Star on GitHub". */
	headerActions?: ReactNode;
}

/** The whole editor screen. The /editor page renders it; other apps can reuse it. */
export default function EditorView({ headerActions }: EditorViewProps) {
	useEffect(() => {
		void loadBuyMeCoffeeWidget();
		void restoreCustomColors();
	}, []);

	void usePreventContextMenu();
	void useOneColorPerColumn();

	return (
		<MainLayout>
			<MeshGradient />
			{/* <FeedbackWidget key={"sentry-feedback"} /> */}

			<Suspense fallback={null}>
				<SeparatorsContainer />
			</Suspense>
			<Suspense fallback={null}>
				<AppTutorial />
			</Suspense>

			<div className="relative min-h-screen px-6 py-9 lg:px-12">
				<div className="flex justify-between gap-x-6">
					<Suspense
						fallback={
							<div className="h-6 w-24 animate-pulse rounded bg-slate-800/50" />
						}
					>
						<Editor headerActions={headerActions} />
					</Suspense>
					<Suspense
						fallback={
							<div className="h-6 w-24 animate-pulse rounded bg-slate-800/50" />
						}
					>
						<Toolbar />
					</Suspense>
				</div>
			</div>

			<div id="supportByBMC" />
		</MainLayout>
	);
}
