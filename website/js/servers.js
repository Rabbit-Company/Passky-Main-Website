let serverReportChart;
Chart.defaults.color = "#a7abb3";

const servers = [
	{ name: "Europe", domain: "https://eu.passky.org", location: "eu" },
	{ name: "America", domain: "https://us.passky.org", location: "us" },
];

const serverList = document.getElementById("public-servers-list");
serverList.innerHTML = servers
	.map(
		(server, i) => `
			<article class="public-server-card">
				<div class="public-server-header">
					<div class="public-server-identity">
						<img src="images/flags/${server.location}.png" alt="" width="48" height="48" />
						<div>
							<h3>${server.name}</h3>
							<p>${server.domain.replace("https://", "")}</p>
						</div>
					</div>
					<span id="srv-status-${i}" class="server-status" data-state="checking" aria-live="polite">Checking</span>
				</div>
				<dl class="public-server-metrics">
					<div><dt>Accounts</dt><dd id="srv-accounts-${i}">—</dd></div>
					<div><dt>Passwords</dt><dd id="srv-passwords-${i}">—</dd></div>
					<div><dt>Version</dt><dd id="srv-version-${i}">—</dd></div>
					<div><dt>Latency</dt><dd id="srv-latency-${i}">—</dd></div>
				</dl>
				<button class="public-server-inspect" type="button" data-inspect-server="${server.domain.replace("https://", "")}">View activity</button>
			</article>`,
	)
	.join("");

function renderServerInfo(i, data, latency) {
	const accountCount = Number(data.users).toLocaleString();
	const passwordCount = Number(data.passwords).toLocaleString();
	document.getElementById(`srv-accounts-${i}`).textContent = data.maxUsers >= 0 ? `${accountCount} / ${Number(data.maxUsers).toLocaleString()}` : accountCount;
	document.getElementById(`srv-passwords-${i}`).textContent = passwordCount;
	document.getElementById(`srv-version-${i}`).textContent = data.version;
	document.getElementById(`srv-latency-${i}`).textContent = `${latency} ms`;
	const status = document.getElementById(`srv-status-${i}`);
	status.textContent = "Online";
	status.dataset.state = "online";
}

function showServerUnavailable(i) {
	const status = document.getElementById(`srv-status-${i}`);
	status.textContent = "Unavailable";
	status.dataset.state = "unavailable";
	document.getElementById(`srv-latency-${i}`).textContent = "—";
}

async function fetchServerInfo(i) {
	const start = performance.now();
	try {
		const response = await fetch(`${servers[i].domain}?action=getInfo`);
		if (!response.ok) throw new Error("Server request failed");
		const data = await response.json();
		if (data.error !== 0) throw new Error("Server returned an error");
		const latency = Math.round(performance.now() - start);
		renderServerInfo(i, data, latency);
		try {
			localStorage.setItem(`data-${i}`, JSON.stringify(data));
			localStorage.setItem(`latency-${i}`, String(latency));
			localStorage.setItem(`time-${i}`, String(Date.now()));
		} catch {}
	} catch {
		showServerUnavailable(i);
	}
}

for (let i = 0; i < servers.length; i++) {
	try {
		const data = JSON.parse(localStorage.getItem(`data-${i}`));
		const latency = Number(localStorage.getItem(`latency-${i}`));
		const fetchedAt = Number(localStorage.getItem(`time-${i}`));
		if (data?.error === 0 && latency > 0 && fetchedAt + 10000 > Date.now()) {
			renderServerInfo(i, data, latency);
			continue;
		}
	} catch {}
	fetchServerInfo(i);
}

const DAY_MS = 86400000;
const inspectorForm = document.getElementById("server-inspector-form");
const serverInput = document.getElementById("server");
const feedback = document.getElementById("server-stats-feedback");
const resultsPanel = document.getElementById("server-inspector-results");
const reportPanel = document.getElementById("server-report");
const reportCanvas = document.getElementById("serverReportChart");
const selection = document.getElementById("report-selection");
const startInput = document.getElementById("report-start");
const endInput = document.getElementById("report-end");
let reportRows = [];
let viewStart = 0;
let viewEnd = 0;
let metric = "total";
let lookupToken = 0;
let drag = null;

function formatBytes(bytes) {
	if (!Number.isFinite(bytes) || bytes < 0) return "—";
	if (bytes === 0) return "0 Bytes";
	const units = ["Bytes", "KB", "MB", "GB", "TB", "PB"];
	const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
	return `${Number((bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1))} ${units[index]}`;
}

function setResource(name, label, percent) {
	document.getElementById(`stats-${name}-text`).textContent = label;
	document.getElementById(`stats-${name}-bar`).style.width = `${Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0))}%`;
}

function resetDashboard() {
	resultsPanel.hidden = true;
	reportPanel.hidden = true;
	reportRows = [];
	metric = "total";
	drag = null;
	selection.hidden = true;
	if (serverReportChart) {
		serverReportChart.destroy();
		serverReportChart = undefined;
	}
	for (const name of ["cpu", "ram", "storage"]) setResource(name, "—", 0);
	for (const name of ["accounts", "passwords", "version"]) document.getElementById(`stats-${name}-text`).textContent = "—";
}

async function requestServerData(domain, action) {
	const response = await fetch(`https://${domain}?action=${action}`);
	if (!response.ok) throw new Error(`${action} request failed`);
	const data = await response.json();
	if (data?.error !== 0) throw new Error(`${action} returned an error`);
	return data;
}

function renderStats(data) {
	const cpu = Number(data.cpu) * 100;
	setResource("cpu", Number.isFinite(cpu) ? `${Math.round(cpu)}%` : "—", cpu);
	const memoryUsed = Number(data.memoryUsed) * 1000;
	const memoryTotal = Number(data.memoryTotal) * 1000;
	setResource("ram", `${formatBytes(memoryUsed)} / ${formatBytes(memoryTotal)}`, memoryTotal > 0 ? (memoryUsed / memoryTotal) * 100 : 0);
	const diskUsed = Number(data.diskUsed);
	const diskTotal = Number(data.diskTotal);
	setResource("storage", `${formatBytes(diskUsed)} / ${formatBytes(diskTotal)}`, diskTotal > 0 ? (diskUsed / diskTotal) * 100 : 0);
}

function renderInfo(data) {
	const users = Number(data.users);
	const maxUsers = Number(data.maxUsers);
	document.getElementById("stats-accounts-text").textContent = Number.isFinite(users)
		? `${users.toLocaleString()}${maxUsers >= 0 ? ` / ${maxUsers.toLocaleString()}` : ""}`
		: "—";
	const passwords = Number(data.passwords);
	document.getElementById("stats-passwords-text").textContent = Number.isFinite(passwords) ? passwords.toLocaleString() : "—";
	document.getElementById("stats-version-text").textContent = data.version || "—";
}

function buildReportRows(results) {
	const daily = new Map();
	for (const row of results) {
		if (!/^\d{4}-\d{2}-\d{2}$/.test(row.date)) continue;
		const day = Date.parse(`${row.date}T00:00:00Z`);
		const newcomers = Number(row.newcomers);
		if (!Number.isFinite(day) || !Number.isFinite(newcomers)) continue;
		daily.set(day, (daily.get(day) || 0) + newcomers);
	}
	const dates = [...daily.keys()].sort((a, b) => a - b);
	if (!dates.length) return [];
	const rows = [];
	let total = 0;
	for (let day = dates[0]; day <= dates[dates.length - 1]; day += DAY_MS) {
		const newcomers = daily.get(day) || 0;
		total += newcomers;
		rows.push({ date: new Date(day).toISOString().slice(0, 10), newcomers, total });
	}
	return rows;
}

function formatDate(date) {
	return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

function setView(start, end) {
	if (!reportRows.length) return;
	const max = reportRows.length - 1;
	viewStart = Math.max(0, Math.min(max, Math.round(start)));
	viewEnd = Math.max(viewStart, Math.min(max, Math.round(end)));
	updateReport();
}

function selectRange(days) {
	const end = reportRows.length - 1;
	setView(days === "all" ? 0 : Math.max(0, end - Number(days) + 1), end);
}

function panView(days) {
	const span = viewEnd - viewStart;
	const start = Math.max(0, Math.min(reportRows.length - 1 - span, viewStart + days));
	setView(start, start + span);
}

function zoomView(factor) {
	const currentLength = viewEnd - viewStart + 1;
	const length = Math.max(2, Math.min(reportRows.length, Math.round(currentLength * factor)));
	const center = (viewStart + viewEnd) / 2;
	const start = Math.max(0, Math.min(reportRows.length - length, Math.round(center - (length - 1) / 2)));
	setView(start, start + length - 1);
}

function updateReport() {
	const visible = reportRows.slice(viewStart, viewEnd + 1);
	const rangeStart = reportRows[viewStart];
	const rangeEnd = reportRows[viewEnd];
	startInput.value = rangeStart.date;
	endInput.value = rangeEnd.date;
	const newcomers = visible.reduce((sum, row) => sum + row.newcomers, 0);
	document.getElementById("report-summary").textContent =
		`${formatDate(rangeStart.date)} to ${formatDate(rangeEnd.date)} | ${newcomers.toLocaleString()} new accounts | ${rangeEnd.total.toLocaleString()} total`;
	for (const button of document.querySelectorAll("[data-range]")) {
		const days = button.dataset.range;
		const active = viewEnd === reportRows.length - 1 && viewStart === (days === "all" ? 0 : Math.max(0, reportRows.length - Number(days)));
		button.setAttribute("aria-pressed", String(active));
	}
	for (const button of document.querySelectorAll("[data-metric]")) button.setAttribute("aria-pressed", String(button.dataset.metric === metric));
	document.getElementById("report-prev").disabled = viewStart === 0;
	document.getElementById("report-next").disabled = viewEnd === reportRows.length - 1;
	document.getElementById("report-zoom-in").disabled = visible.length <= 2;
	document.getElementById("report-zoom-out").disabled = visible.length === reportRows.length;
	const labels = visible.map((row) => row.date);
	const values = visible.map((row) => (metric === "total" ? row.total : row.newcomers));
	const label = metric === "total" ? "Total accounts" : "New accounts";
	reportCanvas.setAttribute("aria-label", `${label} from ${rangeStart.date} to ${rangeEnd.date}`);
	if (!serverReportChart) {
		serverReportChart = new Chart(reportCanvas, {
			type: "line",
			data: {
				labels,
				datasets: [
					{
						label,
						data: values,
						borderColor: "#a5b4fc",
						backgroundColor: "rgba(129, 140, 248, 0.14)",
						borderWidth: 2,
						fill: true,
						tension: 0.2,
						pointRadius: visible.length <= 31 ? 2 : 0,
						pointHoverRadius: 5,
						pointHitRadius: 12,
					},
				],
			},
			options: {
				animation: false,
				responsive: true,
				maintainAspectRatio: false,
				interaction: { intersect: false, mode: "index" },
				plugins: { legend: { display: false }, tooltip: { callbacks: { title: (items) => formatDate(visible[items[0].dataIndex].date) } } },
				scales: {
					x: {
						grid: { color: "rgba(156, 163, 175, 0.1)" },
						ticks: {
							maxTicksLimit: 7,
							callback(value) {
								return formatDate(this.getLabelForValue(value));
							},
						},
					},
					y: { beginAtZero: metric === "new", grid: { color: "rgba(156, 163, 175, 0.1)" }, ticks: { precision: 0 } },
				},
			},
		});
	} else {
		serverReportChart.data.labels = labels;
		serverReportChart.data.datasets[0].label = label;
		serverReportChart.data.datasets[0].data = values;
		serverReportChart.data.datasets[0].pointRadius = visible.length <= 31 ? 2 : 0;
		serverReportChart.options.scales.y.beginAtZero = metric === "new";
		serverReportChart.options.plugins.tooltip.callbacks.title = (items) => formatDate(visible[items[0].dataIndex].date);
		serverReportChart.update("none");
	}
}

function renderReport(data) {
	if (!Array.isArray(data.results)) throw new Error("Missing report data");
	reportRows = buildReportRows(data.results);
	if (!reportRows.length) throw new Error("Empty report");
	const firstDate = reportRows[0].date;
	const lastDate = reportRows[reportRows.length - 1].date;
	for (const input of [startInput, endInput]) {
		input.min = firstDate;
		input.max = lastDate;
	}
	reportPanel.hidden = false;
	selectRange(30);
}

inspectorForm.addEventListener("submit", async (event) => {
	event.preventDefault();
	const domain = serverInput.value
		.trim()
		.replace(/^https?:\/\//i, "")
		.split(/[/?#]/)[0];
	if (!domain) {
		serverInput.focus();
		return;
	}
	serverInput.value = domain;
	const token = ++lookupToken;
	resetDashboard();
	feedback.textContent = `Loading ${domain}…`;
	feedback.dataset.state = "loading";
	const actions = [
		["getStats", renderStats],
		["getInfo", renderInfo],
		["getReport", renderReport],
	];
	const responses = await Promise.all(
		actions.map(async ([action]) => {
			try {
				return await requestServerData(domain, action);
			} catch {
				return null;
			}
		}),
	);
	if (token !== lookupToken) return;
	if (responses.some(Boolean)) {
		document.getElementById("server-dashboard-domain").textContent = domain;
		resultsPanel.hidden = false;
	}
	const loaded = responses.map((data, index) => {
		if (!data) return false;
		try {
			actions[index][1](data);
			return true;
		} catch {
			return false;
		}
	});
	if (loaded.some(Boolean)) {
		feedback.textContent = loaded.every(Boolean) ? `Showing data for ${domain}.` : `Showing available data for ${domain}. Some details could not be loaded.`;
		feedback.dataset.state = "success";
	} else {
		resultsPanel.hidden = true;
		feedback.textContent = `Could not load data from ${domain}. Check the address and try again.`;
		feedback.dataset.state = "error";
	}
});

serverList.addEventListener("click", (event) => {
	const button = event.target.closest("[data-inspect-server]");
	if (!button) return;
	serverInput.value = button.dataset.inspectServer;
	inspectorForm.requestSubmit();
	document.getElementById("stats").scrollIntoView({ behavior: "smooth" });
});

for (const button of document.querySelectorAll("[data-range]")) button.addEventListener("click", () => selectRange(button.dataset.range));
for (const button of document.querySelectorAll("[data-metric]"))
	button.addEventListener("click", () => {
		metric = button.dataset.metric;
		updateReport();
	});
document.getElementById("report-prev").addEventListener("click", () => panView(-Math.max(1, Math.round((viewEnd - viewStart + 1) / 2))));
document.getElementById("report-next").addEventListener("click", () => panView(Math.max(1, Math.round((viewEnd - viewStart + 1) / 2))));
document.getElementById("report-zoom-in").addEventListener("click", () => zoomView(0.5));
document.getElementById("report-zoom-out").addEventListener("click", () => zoomView(2));
document.getElementById("report-reset").addEventListener("click", () => selectRange(30));
document.getElementById("report-apply").addEventListener("click", () => {
	if (!reportRows.length || !startInput.value || !endInput.value) return;
	const start = Date.parse(`${startInput.value}T00:00:00Z`);
	const end = Date.parse(`${endInput.value}T00:00:00Z`);
	if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) {
		document.getElementById("report-summary").textContent = "Choose a valid date range with the start before the end.";
		return;
	}
	const first = Date.parse(`${reportRows[0].date}T00:00:00Z`);
	setView((start - first) / DAY_MS, (end - first) / DAY_MS);
});

function chartX(event) {
	return event.clientX - reportCanvas.getBoundingClientRect().left;
}

reportCanvas.addEventListener("pointerdown", (event) => {
	if (!serverReportChart || event.pointerType === "touch" || event.button !== 0) return;
	const x = chartX(event);
	const area = serverReportChart.chartArea;
	if (x < area.left || x > area.right) return;
	drag = { x, start: viewStart, end: viewEnd, pan: event.shiftKey };
	reportCanvas.setPointerCapture(event.pointerId);
});

reportCanvas.addEventListener("pointermove", (event) => {
	if (!drag || drag.pan) return;
	const area = serverReportChart.chartArea;
	const x = Math.max(area.left, Math.min(area.right, chartX(event)));
	selection.style.left = `${Math.min(drag.x, x)}px`;
	selection.style.width = `${Math.abs(x - drag.x)}px`;
	selection.hidden = Math.abs(x - drag.x) < 4;
});

function finishDrag(event) {
	if (!drag || !serverReportChart) return;
	selection.hidden = true;
	const area = serverReportChart.chartArea;
	const x = Math.max(area.left, Math.min(area.right, chartX(event)));
	const width = area.right - area.left;
	const span = drag.end - drag.start;
	if (drag.pan) {
		const days = Math.round(((drag.x - x) / width) * Math.max(1, span));
		if (days) panView(days);
	} else if (Math.abs(x - drag.x) > 8) {
		const left = Math.min(drag.x, x);
		const right = Math.max(drag.x, x);
		const start = drag.start + Math.floor(((left - area.left) / width) * span);
		const end = drag.start + Math.ceil(((right - area.left) / width) * span);
		setView(start, end);
	}
	drag = null;
}

reportCanvas.addEventListener("pointerup", finishDrag);
reportCanvas.addEventListener("pointercancel", () => {
	drag = null;
	selection.hidden = true;
});
