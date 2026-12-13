// Writes the table and notes of website/compare.html:
//   bun run compare
// The data comes from scripts/comparison.ts in the Passky-Server repository next to this one, which also
// makes the table in its README, so both always say the same.

import { join } from "node:path";

import { groups, legend, managers, noteNumber, notes, type Cell, type Tone } from "../../Passky-Server/scripts/comparison.ts";

const tones: Record<Tone, string> = { good: "text-green-400", bad: "text-red-400", mixed: "text-yellow-400", plain: "text-gray-300" };

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const withLinks = (markdown: string) => escape(markdown).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a class="text-blue-400" href="$2" target="_blank">$1</a>');

function cell(value: Cell, passky: boolean): string {
	const [text, tone] = value;
	const number = noteNumber(value);
	const mark = number ? `<sup class="ml-0.5"><a href="#note-${number}" aria-label="Note ${number}">${number}</a></sup>` : "";
	const words = escape(text.replace("-\n", "-").replace("\n", " "));
	return `<td class="px-4 py-4 text-center text-sm font-semibold ${tones[tone]}${passky ? " bg-indigo-950" : ""}">${words}${mark}</td>`;
}

const head = managers
	.map(
		(name, index) => `<th scope="col" class="px-4 py-4 text-center text-base font-bold text-white${index === 0 ? " bg-indigo-950" : ""}">${escape(name)}</th>`,
	)
	.join("\n");
const body = groups
	.map(([title, rows]) => {
		const lines = rows.map(
			([label, cells]) =>
				`<tr><th scope="row" class="sticky left-0 bg-gray-800 px-4 py-4 text-left text-sm font-semibold text-white">${escape(label)}</th>\n${cells.map((value, index) => cell(value, index === 0)).join("\n")}</tr>`,
		);
		return `<tbody class="divide-y divide-gray-700">
<tr class="bg-gray-900"><th scope="rowgroup" colspan="${managers.length + 1}" class="px-4 py-2 text-left text-sm font-semibold uppercase tracking-wider text-gray-400"><span class="sticky left-4">${escape(title)}</span></th></tr>
${lines.join("\n")}
</tbody>`;
	})
	.join("\n");

const table = `<table class="min-w-full divide-y divide-gray-700">
<caption class="sr-only">Passky compared with ${managers.slice(1, -1).join(", ")} and ${managers.at(-1)}</caption>
<thead><tr><th scope="col" class="sticky left-0 bg-gray-800 px-4 py-4 text-left"><span class="sr-only">Feature</span></th>
${head}</tr></thead>
${body}
</table>`;

const footnotes = `${legend.map((text) => `<p class="mb-2">${withLinks(text)}</p>`).join("\n")}
<h2 class="mt-6 text-lg font-semibold text-white">Notes and sources</h2>
<ol class="mt-4 list-decimal space-y-1 pl-6">
${notes.map((note, index) => `<li id="note-${index + 1}">${withLinks(note)}</li>`).join("\n")}
</ol>`;

const file = join(import.meta.dir, "..", "website", "compare.html");
let page = await Bun.file(file).text();
for (const [name, content] of Object.entries({ table, footnotes })) {
	const block = new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`);
	if (!block.test(page)) throw new Error(`compare.html has no ${name} block`);
	page = page.replace(block, (_, start: string, end: string) => `${start}\n${content}\n${end}`);
}
await Bun.write(file, page);
