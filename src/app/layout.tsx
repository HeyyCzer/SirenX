import AppShell from "@/components/AppShell";
import { siteMetadata } from "@/config/site-metadata";

export const metadata = siteMetadata;

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return <AppShell>{children}</AppShell>;
}
