import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import * as Sentry from "@sentry/nextjs";
import { exportXmlFile, importXmlFile } from "@/services/xml-file.service";
import { defaultLightModel } from "@/store/constants";
import { modalFire } from "../setup";
import { readAsset, resetColorStore } from "../helpers";

const singleSirenXml = `<?xml version="1.0" encoding="UTF-8"?>
<CVehicleModelInfoVarGlobal>
  <Sirens>
    <Item>
      <id value="77" />
      <name>single</name>
      <sequencerBpm value="120" />
      <sirens>
        <Item>
          <flashiness>
            <delta value="0.00000000" />
            <sequencer value="4294967295" />
            <multiples value="1" />
          </flashiness>
          <color value="0xFFFF0000" />
          <intensity value="1.00000000" />
          <scaleFactor value="100" />
        </Item>
        <Item>
          <flashiness>
            <delta value="0.00000000" />
            <sequencer value="0" />
            <multiples value="1" />
          </flashiness>
          <color value="0xFF0000FF" />
          <intensity value="1.00000000" />
          <scaleFactor value="100" />
        </Item>
      </sirens>
    </Item>
  </Sirens>
</CVehicleModelInfoVarGlobal>`;

beforeEach(() => {
	resetColorStore();
	modalFire.mockClear();
	modalFire.mockImplementation(async () => ({ isConfirmed: false }));
});

describe("importXmlFile", () => {
	test("rejects invalid XML", async () => {
		expect(await importXmlFile("<a><b></a>")).toBeUndefined();
		expect(modalFire).toHaveBeenCalledWith(
			expect.objectContaining({ icon: "error", text: expect.stringContaining("not a valid .meta") }),
		);
	});

	test("rejects XML without sirens", async () => {
		const result = await importXmlFile(
			"<CVehicleModelInfoVarGlobal><Kits/></CVehicleModelInfoVarGlobal>",
		);
		expect(result).toBeUndefined();
		expect(modalFire).toHaveBeenCalledWith(
			expect.objectContaining({ text: expect.stringContaining("does not contain any siren data") }),
		);
	});

	test("imports a file with a single siren without asking", async () => {
		const result = await importXmlFile(singleSirenXml);

		expect(modalFire).not.toHaveBeenCalled();
		expect(result?.id).toBe("77");
		expect(result?.name).toBe("single");
		expect(result?.bpm).toBe(120);
		expect(result?.lights[0][0].color).toBe("red");
		expect(result?.lights[0][1].color).toBe("none");
		expect(result?.file.CVehicleModelInfoVarGlobal).toBeDefined();
	});

	test("asks which siren to edit when there are several", async () => {
		modalFire.mockImplementation(async () => ({ isConfirmed: true, value: "2458" }));

		const result = await importXmlFile(readAsset("carcols.meta"));

		expect(modalFire).toHaveBeenCalledTimes(1);
		expect(modalFire).toHaveBeenCalledWith(
			expect.objectContaining({
				input: "select",
				inputOptions: {
					"9432": "ambulancekitwrs (ID: 9432)",
					"2458": expect.stringContaining("(ID: 2458)"),
				},
			}),
		);
		expect(result?.id).toBe("2458");
		expect(result?.bpm).toBe(350);
	});

	test("returns nothing when the siren selection is cancelled", async () => {
		modalFire.mockImplementation(async () => ({ isConfirmed: false }));
		expect(await importXmlFile(readAsset("carcols.meta"))).toBeUndefined();
	});

	test("shows an error when a siren has no id", async () => {
		const xml = `<CVehicleModelInfoVarGlobal><Sirens>
			<Item><id value="1"/></Item><Item><name>broken</name></Item>
		</Sirens></CVehicleModelInfoVarGlobal>`;
		expect(await importXmlFile(xml)).toBeUndefined();
		expect(modalFire).toHaveBeenCalledWith(
			expect.objectContaining({ title: "Error while selecting siren" }),
		);
	});

	test("shows a friendly error when the siren has no <sirens> section", async () => {
		// e.g. files using <aSirens> or <siren1>..<sirenN> instead of <sirens><Item>
		const xml = `<CVehicleModelInfoVarGlobal><Sirens><Item>
			<id value="999"/><name>random</name><sequencerBpm value="600"/>
			<aSirens><Item><color value="0xFFFF0000"/><sequencer value="1"/></Item></aSirens>
		</Item></Sirens></CVehicleModelInfoVarGlobal>`;
		expect(await importXmlFile(xml)).toBeUndefined();
		expect(modalFire).toHaveBeenCalledWith(
			expect.objectContaining({
				title: "Error while importing",
				text: expect.stringContaining('"random" (ID: 999) has no <sirens> section'),
			}),
		);
	});

	test("handles sirens with duplicated <id>/<name> tags", async () => {
		const sirenBody = `
			<sequencerBpm value="300"/>
			<sirens><Item>
				<flashiness><delta value="0"/><sequencer value="4294967295"/><multiples value="1"/></flashiness>
				<color value="0xFFFF0000"/><intensity value="1"/><scaleFactor value="100"/>
			</Item></sirens>`;
		const xml = `<CVehicleModelInfoVarGlobal><Sirens>
			<Item><id value="10"/><id value="10"/><name>dup</name><name>dup</name>${sirenBody}</Item>
			<Item><id value="20"/><name>single</name>${sirenBody}</Item>
		</Sirens></CVehicleModelInfoVarGlobal>`;
		modalFire.mockImplementation(async () => ({ isConfirmed: true, value: "10" }));

		const result = await importXmlFile(xml);

		expect(modalFire).toHaveBeenCalledWith(
			expect.objectContaining({
				inputOptions: { "10": "dup (ID: 10)", "20": "single (ID: 20)" },
			}),
		);
		expect(result?.id).toBe("10");
		expect(result?.name).toBe("dup");
		expect(result?.lights[0][0].color).toBe("red");
		expect(result?.file.CVehicleModelInfoVarGlobal.Sirens.Item[0].id).toEqual({
			$: { value: "10" },
		});
	});

	test("imports custom colors", async () => {
		const result = await importXmlFile(readAsset("carcols-custom-colors.meta"));
		const colors = new Set(
			result?.lights.flatMap((row) => row.map((cell) => cell.color)),
		);
		expect(colors.has("CUSTOM_0xFF00B5FF")).toBe(true);
		expect(colors.has("CUSTOM_0xFFFF5000")).toBe(true);
		expect(colors.has("red")).toBe(true);
	});
});

describe("exportXmlFile", () => {
	let clickSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		clickSpy = spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
	});

	afterEach(() => {
		clickSpy.mockRestore();
	});

	const makeEditor = async () => {
		const imported = await importXmlFile(singleSirenXml);
		return {
			sirenId: imported!.id,
			newSirenId: "88",
			newSirenName: "renamed",
			uploadedFile: imported!.file,
			lights: imported!.lights,
			bpm: 240,
		};
	};

	test("downloads the generated XML", async () => {
		const editor = await makeEditor();
		const result = exportXmlFile(editor, { totalColumns: 2 }, "out.meta");

		expect(result).toBeArray();
		const [content] = result as [string, any];
		expect(content).toContain('<id value="88"/>');
		expect(content).toContain("<name>renamed</name>");
		expect(content).toContain('<sequencerBpm value="240"/>');
		expect(clickSpy).toHaveBeenCalledTimes(1);

		const anchor = clickSpy.mock.contexts[0] as unknown as HTMLAnchorElement;
		expect(anchor.getAttribute("download")).toBe("out.meta");
		expect(decodeURIComponent(anchor.getAttribute("href")!)).toBe(
			`data:text/plain;charset=utf-8,${content}`,
		);
		expect(document.body.contains(anchor)).toBe(false);
	});

	test("does not mutate the editor state", async () => {
		const editor = await makeEditor();
		const snapshot = structuredClone(editor);
		exportXmlFile(editor, { totalColumns: 3 }, "out.meta");
		expect(editor).toEqual(snapshot);
	});

	test("shows an error when export fails", async () => {
		const captureSpy = spyOn(Sentry, "captureMessage");
		const editor = await makeEditor();
		editor.lights = { 0: { 0: { ...defaultLightModel, color: "unknown-color" } } } as any;

		expect(exportXmlFile(editor, { totalColumns: 1 }, "out.meta")).toBeUndefined();
		expect(modalFire).toHaveBeenCalledWith(
			expect.objectContaining({ title: "Error while exporting" }),
		);
		expect(captureSpy).toHaveBeenCalled();
		expect(clickSpy).not.toHaveBeenCalled();
	});
});
