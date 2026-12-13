import { readFileSync } from "node:fs";
import { join } from "node:path";
import { useColorStore } from "@/store/color.store";

const initialColors = structuredClone(useColorStore.getState().colors);

export const resetColorStore = () => {
	useColorStore.setState({ colors: structuredClone(initialColors) }, true);
	for (const style of document.querySelectorAll("style[data-custom-color]")) {
		style.remove();
	}
	document.documentElement.removeAttribute("style");
};

export const readAsset = (name: string) =>
	readFileSync(join(import.meta.dir, "..", "assets", name), "utf-8");
