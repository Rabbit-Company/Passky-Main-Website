// Writes a .env file for Passky Server 10.1 and newer. Nothing leaves the browser.

const limiters = [
	["getInfo", "GET_INFO"],
	["getStats", "GET_STATS"],
	["getReport", "GET_REPORT"],
	["getToken", "GET_TOKEN"],
	["getKdf", "GET_KDF"],
	["getPasswords", "GET_PASSWORDS"],
	["savePassword", "SAVE_PASSWORD"],
	["editPassword", "EDIT_PASSWORD"],
	["deletePassword", "DELETE_PASSWORD"],
	["deletePasswords", "DELETE_PASSWORDS"],
	["importPasswords", "IMPORT_PASSWORDS"],
	["createAccount", "CREATE_ACCOUNT"],
	["deleteAccount", "DELETE_ACCOUNT"],
	["changeMasterPassword", "CHANGE_MASTER_PASSWORD"],
	["forgotUsername", "FORGOT_USERNAME"],
	["enable2fa", "ENABLE_2FA"],
	["disable2fa", "DISABLE_2FA"],
	["addYubiKey", "ADD_YUBIKEY"],
	["removeYubiKey", "REMOVE_YUBIKEY"],
	["upgradeAccount", "UPGRADE_ACCOUNT"],
];

const element = (id) => document.getElementById(id);
const value = (id) => element(id).value.trim();
const checked = (id) => element(id).checked;

/**
 * A value for the .env file in single quotes, which Docker Compose and Bun both read literally, so spaces, #, $ and
 * double quotes survive. Values with a single quote are refused in problem().
 */
const quoted = (text) => `'${text}'`;

function showWhen(id, visible) {
	element(id).classList.toggle("hidden", !visible);
}

function updateVisibility() {
	showWhen("sqlite-settings", checked("database-sqlite"));
	showWhen("mysql-settings", checked("database-mysql"));
	showWhen("postgres-settings", checked("database-postgres"));
	showWhen("smtp-settings", checked("email-smtp"));
	showWhen("metrics-settings", checked("metrics-enabled"));
	showWhen("limiter-settings", checked("limiter-enabled"));
}

for (const id of ["database-sqlite", "database-mysql", "database-postgres", "email-disabled", "email-smtp", "metrics-enabled", "limiter-enabled"]) {
	element(id).addEventListener("change", updateVisibility);
}
updateVisibility();

function randomPassword(length = 32) {
	const characters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
	const limit = 256 - (256 % characters.length);
	let result = "";
	while (result.length < length) {
		for (const byte of crypto.getRandomValues(new Uint8Array(length))) {
			if (byte < limit && result.length < length) result += characters[byte % characters.length];
		}
	}
	return result;
}

element("admin-password-generate").addEventListener("click", () => {
	element("admin-password").value = randomPassword();
});

function databaseLines() {
	if (checked("database-postgres")) return [`DATABASE_URL=${quoted(value("postgres-url"))}`];
	if (checked("database-mysql")) {
		return [
			"DATABASE_ENGINE=mysql",
			`MYSQL_HOST=${quoted(value("mysql-host"))}`,
			`MYSQL_PORT=${value("mysql-port")}`,
			`MYSQL_DATABASE=${quoted(value("mysql-database"))}`,
			`MYSQL_USER=${quoted(value("mysql-user"))}`,
			`MYSQL_PASSWORD=${quoted(element("mysql-password").value)}`,
			`MYSQL_SSL=${checked("mysql-ssl")}`,
			`MYSQL_SSL_CA=${quoted(value("mysql-ca-certificate"))}`,
		];
	}
	return ["DATABASE_ENGINE=sqlite", `DATABASE_FILE=${quoted(value("sqlite-name"))}`];
}

function generateEnv() {
	return [
		"#",
		"# Passky Server configuration",
		"# https://passky.org/configurator",
		`# ${new Date().toISOString()}`,
		"#",
		"",
		"# Server",
		`SERVER_CORES=${value("server-cores")}`,
		`SERVER_LOCATION=${value("server-country")}`,
		`TRUSTED_PROXIES=${quoted(value("trusted-proxies"))}`,
		`BURROWGATE_ORIGIN_SECRET=${quoted(value("burrowgate-secret"))}`,
		"",
		"# Admin panel",
		`ADMIN_USERNAME=${quoted(value("admin-username"))}`,
		`ADMIN_PASSWORD=${quoted(element("admin-password").value)}`,
		`ADMIN_SESSION_TTL=${value("admin-session-ttl")}`,
		`CF_TURNSTILE_SITE_KEY=${quoted(value("captcha-sitekey"))}`,
		`CF_TURNSTILE_SECRET_KEY=${quoted(value("captcha-secretkey"))}`,
		"",
		"# Security keys",
		`WEBAUTHN_RP_ID=${quoted(value("webauthn-rp-id"))}`,
		`WEBAUTHN_RP_NAME=${quoted(value("webauthn-rp-name"))}`,
		`WEBAUTHN_ORIGINS=${quoted(value("webauthn-origins"))}`,
		`YUBI_CLOUD=${quoted(value("yubi-cloud"))}`,
		`YUBI_ID=${value("yubi-id")}`,
		"",
		"# Accounts",
		`ACCOUNT_MAX=${value("account-max")}`,
		`ACCOUNT_MAX_PASSWORDS=${value("account-password-limit")}`,
		`ACCOUNT_PREMIUM=${value("account-premium")}`,
		"",
		"# Database",
		...databaseLines(),
		`MYSQL_CACHE_MODE=${value("database-cache-mode")}`,
		"",
		"# Redis",
		`REDIS_HOST=${quoted(value("redis-host"))}`,
		`REDIS_PORT=${value("redis-port")}`,
		`REDIS_PASSWORD=${quoted(element("redis-password").value)}`,
		"",
		"# Email",
		`MAIL_ENABLED=${checked("email-smtp")}`,
		`MAIL_HOST=${quoted(value("smtp-host"))}`,
		`MAIL_PORT=${value("smtp-port")}`,
		`MAIL_USERNAME=${quoted(value("smtp-username"))}`,
		`MAIL_PASSWORD=${quoted(element("smtp-password").value)}`,
		`MAIL_USE_TLS=${checked("smtp-tls")}`,
		"",
		"# Monitoring",
		`REPORTS_ENABLED=${checked("reports-enabled")}`,
		`STATS_ENABLED=${checked("stats-enabled")}`,
		`METRICS_ENABLED=${checked("metrics-enabled")}`,
		`METRICS_TOKEN=${quoted(value("metrics-token"))}`,
		`LOG_PRESET=${value("log-preset")}`,
		`LOKI_URL=${quoted(value("loki-url"))}`,
		`LOKI_USERNAME=${quoted(value("loki-username"))}`,
		`LOKI_PASSWORD=${quoted(element("loki-password").value)}`,
		"",
		"# Rate limits, in seconds between two requests from one IP address",
		`LIMITER_ENABLED=${checked("limiter-enabled")}`,
		...limiters.map(([id, name]) => `LIMITER_${name}=${value(`limiter-${id}`)}`),
		"",
	].join("\n");
}

/** The first problem that would stop the server from working as intended, or null. */
function problem() {
	const withQuote = [...document.querySelectorAll("input")].find((input) => input.value.includes("'"));
	if (withQuote)
		return `Remove the ' character from ${document.querySelector(`label[for="${withQuote.id}"]`)?.textContent.replace("*", "").trim() ?? withQuote.id}. The .env file can not hold it.`;
	if (value("admin-username") === "") return "Enter a username for the admin panel.";
	if (element("admin-password").value.length < 16) return "Use an admin password of at least 16 characters, or generate one.";
	if (checked("database-postgres") && !/^postgres(ql)?:\/\//.test(value("postgres-url"))) return "Enter a PostgreSQL URL that starts with postgres://.";
	if (checked("database-mysql") && element("mysql-password").value === "") return "Enter the password of the MySQL user.";
	return null;
}

element("download-configuration-btn").addEventListener("click", () => {
	const message = problem();
	if (message) return alert(message);
	const name = `${Date.now()}.env`;
	downloadEnv(generateEnv(), name);
	alert(`The configuration file ${name} has been downloaded. Rename it to .env and put it next to docker-compose.yml on your server.`);
});
