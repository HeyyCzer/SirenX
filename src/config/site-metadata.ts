import type { Metadata } from "next";

export const siteMetadata: Metadata = {
	metadataBase: new URL("https://sirenx.heyyczer.com"),
	title: "SirenX - Make GTA V sirens easily",
	description:
		"SirenX is a web-based application that allows you to create and edit your GTA V carcols.meta sirens with ease. What about save your time using a simple and intuitive interface?",

	openGraph: {
		url: "https://sirenx.heyyczer.com",
		locale: "pt_BR",
		images: {
			url: "/images/logo.png",
			width: 256,
			height: 256,
		},
	},
	twitter: {
		card: "summary",
	},
};
