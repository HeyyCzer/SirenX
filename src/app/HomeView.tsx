"use client";

import type { ReactNode } from "react";
import AboutSection from "@/app/components/AboutSection";
import FeaturesSection from "@/app/components/FeaturesSection";
import Hero from "@/app/components/Hero";
import MainLayout from "@/components/MainLayout";
import MeshGradient from "@/components/MeshGradient";

/**
 * The landing page. The / page renders it; other apps can reuse it and add
 * sections after the features list through `children`.
 */
export default function HomeView({ children }: { children?: ReactNode }) {
	return (
		<MainLayout>
			<MeshGradient />
			<main className="relative min-h-screen">
				<Hero />
				<AboutSection />
				<FeaturesSection />
				{children}
			</main>
		</MainLayout>
	);
}
