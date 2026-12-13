import { memo, useCallback } from "react";
import { twMerge } from "tailwind-merge";
import type { VehicleLightKey } from "@/store/constants";
import { useEditorStore } from "@/store/editor.store";

const groups = [
	{
		id: "head",
		label: "Head",
		title: "Headlights",
		lights: [
			{ key: "leftHeadLight", side: "L", title: "Left headlight" },
			{ key: "rightHeadLight", side: "R", title: "Right headlight" },
		],
		style: {
			default: "bg-white/50",
			current: "bg-white drop-shadow-[0px_0px_10px_#ffffff]",
		},
	},
	{
		id: "tail",
		label: "Tail",
		title: "Taillights",
		lights: [
			{ key: "leftTailLight", side: "L", title: "Left taillight" },
			{ key: "rightTailLight", side: "R", title: "Right taillight" },
		],
		style: {
			default: "bg-red-500/50",
			current: "bg-red-500 drop-shadow-[0px_0px_10px_#ff0000]",
		},
	},
] as const satisfies readonly {
	id: string;
	label: string;
	title: string;
	lights: readonly { key: VehicleLightKey; side: string; title: string }[];
	style: { default: string; current: string };
}[];

const cellCn = "my-1 h-6 w-5 rounded-md lg:h-5";

// While dragging with the left button, every hovered cell gets the value
// chosen by the first click (on or off), like a paint bucket.
let dragValue = true;

interface VehicleLightCellProps {
	lightKey: VehicleLightKey;
	side: string;
	title: string;
	style: { default: string; current: string };
	row: number;
	isCurrent: boolean;
	disabled: boolean;
}

const VehicleLightCell = memo(
	({
		lightKey,
		side,
		title,
		style,
		row,
		isCurrent,
		disabled,
	}: VehicleLightCellProps) => {
		const active = useEditorStore(
			(state) => state.vehicleLights?.[lightKey]?.[row] ?? false,
		);
		const setVehicleLight = useEditorStore((state) => state.setVehicleLight);

		const onMouseDown = useCallback(
			(e: React.MouseEvent<HTMLButtonElement>) => {
				e.preventDefault();
				if (disabled) return;
				if (e.buttons === 1) {
					dragValue = !active;
					setVehicleLight({ key: lightKey, row, active: dragValue });
				} else if (e.buttons === 2) {
					setVehicleLight({ key: lightKey, row, active: false });
				}
			},
			[disabled, active, setVehicleLight, lightKey, row],
		);

		const onMouseEnter = useCallback(
			(e: React.MouseEvent<HTMLButtonElement>) => {
				if (disabled) return;
				if (e.buttons === 1) {
					setVehicleLight({ key: lightKey, row, active: dragValue });
				} else if (e.buttons === 2) {
					setVehicleLight({ key: lightKey, row, active: false });
				}
			},
			[disabled, setVehicleLight, lightKey, row],
		);

		return (
			<button
				type="button"
				id={`vehicle-light-${lightKey}-${row}`}
				data-active={active}
				title={`${title} (step ${row + 1})`}
				aria-pressed={active}
				disabled={disabled}
				className={twMerge(
					cellCn,
					"group flex items-center justify-center bg-gray-200/20 font-semibold text-[10px] text-gray-300/50 outline-none",
					active && style.default,
					active && isCurrent && style.current,
				)}
				onMouseDown={onMouseDown}
				onMouseEnter={onMouseEnter}
				onContextMenu={(e) => e.preventDefault()}
			>
				{!disabled && (
					<span className={twMerge(row !== 0 && "hidden group-hover:block")}>
						{side}
					</span>
				)}
			</button>
		);
	},
);
VehicleLightCell.displayName = "VehicleLightCell";

const Divider = () => <div className="mx-1 w-px self-stretch bg-white/10" />;

interface VehicleLightsRowProps {
	row: number;
	isCurrent: boolean;
	disabled?: boolean;
}

/** The four vehicle light cells (head L/R, tail L/R) for one sequencer step. */
export const VehicleLightsRow = memo(
	({ row, isCurrent, disabled = false }: VehicleLightsRowProps) => (
		<>
			{groups.map((group) => (
				<div key={group.id} className="flex gap-x-1">
					<Divider />
					{group.lights.map((light) => (
						<VehicleLightCell
							key={light.key}
							lightKey={light.key}
							side={light.side}
							title={light.title}
							style={group.style}
							row={row}
							isCurrent={isCurrent}
							disabled={disabled}
						/>
					))}
				</div>
			))}
		</>
	),
);
VehicleLightsRow.displayName = "VehicleLightsRow";

/** Header labels aligned with {@link VehicleLightsRow}. */
export const VehicleLightsHeader = () => (
	<>
		{groups.map((group) => (
			<div key={group.id} className="flex gap-x-1">
				<Divider />
				<span
					title={group.title}
					className="flex w-11 items-center justify-center font-semibold text-[9px] text-white/50 uppercase tracking-wider"
				>
					{group.label}
				</span>
			</div>
		))}
	</>
);

/** Placeholder with the same width as {@link VehicleLightsRow}, for rows past step 32. */
export const VehicleLightsSpacer = () => (
	<>
		{groups.map((group) => (
			<div key={group.id} className="flex gap-x-1">
				<Divider />
				<div className="w-11" />
			</div>
		))}
	</>
);
