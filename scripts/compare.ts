// Writes the table and notes of website/compare.html:
//   bun run compare
// The base data comes from scripts/comparison.ts in the neighboring Passky-Server repository.
// Source-backed updates to the website's openness rows live here.

import { join } from "node:path";

import {
	groups as comparisonGroups,
	legend as comparisonLegend,
	managers,
	noteNumber,
	notes as comparisonNotes,
	type Cell,
	type Tone,
} from "../../Passky-Server/scripts/comparison.ts";

const groups: typeof comparisonGroups = comparisonGroups.map(([title, rows]) => [title, rows.map(([label, cells]) => [label, [...cells]])]);
const openness = groups.find(([title]) => title === "Openness")?.[1];
const sourceRow = openness?.find(([label]) => label === "Open source");
const hostingRow = openness?.find(([label]) => label === "Self-hosting");
if (!sourceRow || !hostingRow) throw new Error("Comparison openness rows are missing");

sourceRow[0] = "Open-source app";
for (const index of [3, 5, 6]) sourceRow[1][index] = ["No", "bad"];
for (const index of [2, 3, 4, 5, 6]) hostingRow[1][index] = ["No", "bad"];

const features = groups.find(([title]) => title === "Features")?.[1];
const linuxRow = features?.find(([label]) => label === "Linux app");
const sshRow = features?.find(([label]) => label === "SSH agent");
const pgpRow = features?.find(([label]) => label === "PGP key generation");
if (!linuxRow || !sshRow || !pgpRow) throw new Error("Comparison feature rows are missing");

linuxRow[0] = "Standalone Linux app";
for (const index of [4, 6]) linuxRow[1][index] = ["Browser only", "mixed"];
sshRow[1][3] = ["No", "bad"];
sshRow[1][4] = ["Manual via CLI", "mixed"];
pgpRow[1][2] = ["Proton Mail", "mixed"];
pgpRow[1][5] = ["Requested", "mixed"];

const additionalNotes = [
	"NordPass [says directly that its password manager is closed source](https://nordpass.com/password-manager/).",
	"1Password [describes its product as proprietary](https://1password.com/files/legal/agilebits-dpa-012026.pdf). Its open-source SDKs and dependencies do not make the password manager open source.",
	"LastPass [restricts access to the source code of its service](https://www.lastpass.com/legal-center/terms-of-service/personal) and separately [lists third-party open-source components](https://www.lastpass.com/legal-center/open-source-disclosure).",
	"Proton [says Proton Pass is not designed to be self-hosted](https://proton.me/pass/alternatives/bitwarden-alternative).",
	"No vendor-supported vault server deployment is offered by these products. NordPass calls itself a [cloud-based service](https://nordpass.com/business-partnerships/). Dashlane [hosts its servers on AWS](https://support.dashlane.com/hc/en-us/articles/360012686840-Security-at-Dashlane); its [self-hosted SSO connector](https://support.dashlane.com/hc/en-us/articles/360015973719-Use-self-hosted-SSO-and-SCIM-to-integrate-Dashlane-with-your-IdP) is not a vault server. 1Password's [self-hosted SCIM bridge](https://support.1password.com/provisioning-security/) connects to 1Password's service. LastPass [describes itself as cloud-based](https://www.lastpass.com/password-manager).",
	"Dashlane [says Linux users can use its browser extension and web app](https://support.dashlane.com/hc/en-us/articles/115005432325-Dashlane-in-your-browser), but it does not offer a standalone Linux app.",
	"LastPass [lists browser extensions for Linux](https://lastpass.com/misc_download2.php) and a [Linux installer](https://lastpass.com/lplinux.php), while its standalone desktop app is listed for Windows and macOS.",
	"Dashlane [documents storing an SSH key in a note, then loading it into the system SSH agent with its CLI](https://cli.dashlane.com/personal/vault). This requires a manual command rather than a built-in SSH agent.",
	"[Proton Mail can generate and export PGP keys](https://proton.me/support/pgp-key-management). This is a Proton Mail feature, not a documented Proton Pass vault feature.",
	"A [1Password employee confirmed that native PGP key support was a feature request](https://www.1password.community/1password-at-home-31/storing-pgp-keys-21265) and acknowledged the request again in October 2026.",
	"NordPass [confirmed that it does not provide an integrated SSH agent](https://www.trustpilot.com/review/nordpass.com?page=2) in its August 2026 reply to a customer.",
];
const notes = [...comparisonNotes, ...additionalNotes];
const noteOffsets: Record<string, Record<number, number>> = {
	"Open-source app": { 3: 1, 5: 2, 6: 3 },
	"Self-hosting": { 2: 4, 3: 5, 4: 5, 5: 5, 6: 5 },
	"Standalone Linux app": { 4: 6, 6: 7 },
	"SSH agent": { 3: 11, 4: 8 },
	"PGP key generation": { 2: 9, 5: 10 },
};
const extraNote = (label: string, index: number): number => {
	const offset = noteOffsets[label]?.[index];
	return offset ? comparisonNotes.length + offset : 0;
};
const legend = [
	...comparisonLegend.slice(0, 2),
	"Open-source app refers to the password manager itself, not third-party libraries or SDKs. Self-hosting means running the vault server, not an SSO or provisioning connector.",
	...comparisonLegend.slice(2),
];

const tones: Record<Tone, string> = { good: "text-green-400", bad: "text-red-400", mixed: "text-yellow-400", plain: "text-gray-300" };

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const withLinks = (markdown: string) => escape(markdown).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a class="text-blue-400" href="$2" target="_blank">$1</a>');

function cell(value: Cell, passky: boolean, label: string, index: number): string {
	const [text, tone] = value;
	const number = extraNote(label, index) || noteNumber(value);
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
				`<tr><th scope="row" class="sticky left-0 bg-gray-800 px-4 py-4 text-left text-sm font-semibold text-white">${escape(label)}</th>\n${cells.map((value, index) => cell(value, index === 0, label, index)).join("\n")}</tr>`,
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
