"use client";

import { faGithub } from "@fortawesome/free-brands-svg-icons";
import { faHome, faStar } from "@fortawesome/pro-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";

export default function EditorHeader({ actions }: { actions?: ReactNode }) {
	const [count, setCount] = useState(0);
	useEffect(() => {
		if (process.env.NODE_ENV !== "production") return;

		const fetchData = async () => {
			try {
				const response = await fetch(
					"https://api.github.com/repos/heyyczer/sirenx",
				);
				if (!response.ok) {
					throw new Error(`GitHub API error: ${response.status}`);
				}

				const data = await response.json();
				setCount(data.stargazers_count);
			} catch (error) {
				console.warn("Failed to fetch GitHub stars:", error);
				setCount(0);
			}
		};
		fetchData();
	}, []);

	/*
	 * Two groups: the logo stands on its own, and everything you can act on sits together
	 * on the right. Without that split the three buttons read as one undifferentiated row.
	 */
	return (
		<div className="flex w-full items-center justify-between gap-x-6">
			<Link
				href="/"
				className="group flex items-center gap-x-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 backdrop-blur-sm transition-all hover:border-white/20 hover:bg-white/10"
			>
				<FontAwesomeIcon
					icon={faHome}
					className="text-white/60 transition-colors group-hover:text-emerald-400"
				/>
				<span className="text-lg leading-none font-bold text-white">
					Siren<span className="text-emerald-400">X</span>
				</span>
			</Link>

			<div className="flex items-center gap-x-2">
				<Link
					href="https://github.com/heyyczer/sirenx"
					rel="noopener"
					target="_blank"
					className="flex items-center gap-x-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white/60 backdrop-blur-sm transition-all hover:border-white/20 hover:bg-white/10 hover:text-white"
				>
					<FontAwesomeIcon icon={faGithub} />
					<span className="text-sm">
						<span>Star on GitHub</span>
						{count > 0 && (
							<span className="ml-2 text-xs text-white/40">
								<FontAwesomeIcon icon={faStar} /> {count}
							</span>
						)}
					</span>
				</Link>

				{actions && (
					<>
						{/* Divider: the host app's own actions (3D preview, account) are a separate group. */}
						<span aria-hidden="true" className="mx-1 h-6 w-px bg-white/10" />
						{actions}
					</>
				)}
			</div>
		</div>
	);
}
