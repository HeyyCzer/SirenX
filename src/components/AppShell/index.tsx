import "@/app/styles/fonts.css";
import "@/app/styles/globals.css";
import "@/app/styles/modals.css";
import "@fortawesome/fontawesome-svg-core/styles.css";

import { config } from "@fortawesome/fontawesome-svg-core";
import type { ReactNode } from "react";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import MotionProvider from "@/components/MotionProvider";
import TranslateCompat from "@/components/TranslateCompat";

config.autoAddCss = false;

/**
 * The document every SirenX page lives in: global styles, analytics and providers.
 * The root layout renders it; other apps can reuse it as their own root layout.
 */
export default function AppShell({ children }: { children: ReactNode }) {
	return (
		<html lang="en" data-scroll-behavior="smooth">
			<body className="dark bg-slate-950" suppressHydrationWarning>
				<TranslateCompat />
				<GoogleAnalytics />
				<MotionProvider>{children}</MotionProvider>
			</body>
		</html>
	);
}
