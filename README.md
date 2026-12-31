<h1 align="center">🔒 Passky Main Website 🔒</h1>

[![GitHub issues](https://img.shields.io/github/issues/Rabbit-Company/Passky-Main-Website?color=blue&style=for-the-badge)](https://github.com/Rabbit-Company/Passky-Main-Website/issues)
[![GitHub stars](https://img.shields.io/github/stars/Rabbit-Company/Passky-Main-Website?style=for-the-badge)](https://github.com/Rabbit-Company/Passky-Main-Website/stargazers)
[![GitHub license](https://img.shields.io/github/license/Rabbit-Company/Passky-Main-Website?color=blue&style=for-the-badge)](https://github.com/Rabbit-Company/Passky-Main-Website/blob/main/LICENSE)

This is the source of [passky.org](https://passky.org), the website of Passky, a simple, modern, open source and secure password manager.

### [Download Passky](https://passky.org/download)

## Passky

- [Passky Client](https://github.com/Rabbit-Company/Passky-Client): the apps for Windows, macOS, Linux and Android, the browser extensions for Chrome and Firefox, and the web vault at [vault.passky.org](https://vault.passky.org)
- [Passky Server](https://github.com/Rabbit-Company/Passky-Server): the server that stores the encrypted vaults, for the official servers or your own

The [Passky Server README](https://github.com/Rabbit-Company/Passky-Server#how-it-works) explains how Passky protects your data and how it compares to other password managers.

## Pages

| Page                                            | Content                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------------ |
| [Home](https://passky.org)                      | Features of Passky                                                       |
| [Download](https://passky.org/download)         | Apps, browser extensions and the web vault                               |
| [Pricing](https://passky.org/pricing)           | Free and premium plans                                                   |
| [Compare](https://passky.org/compare)           | Passky next to other password managers                                   |
| [Servers](https://passky.org/servers)           | Status and statistics of the official servers                            |
| [Configurator](https://passky.org/configurator) | Writes the .env file for a self-hosted Passky Server, all in the browser |
| [Contact](https://passky.org/contact)           | FAQ and ways to reach us                                                 |

## Development

The site is plain HTML in `website`, styled with Tailwind CSS. After changing classes, rebuild the stylesheet:

```bash
bun install
bun run build     # writes website/css/tailwind.min.css
bun run compare   # updates the table of website/compare.html from scripts/comparison.ts in ../Passky-Server
```

Links between pages have no `.html` ending, the same as on passky.org, so serve the folder with a static server that supports clean URLs, for example `bunx serve website`.

The screenshots in `website/images/app` come from [Passky Client](https://github.com/Rabbit-Company/Passky-Client): `bun run screenshots` there makes new ones.

## License

The website is licensed under the [GNU General Public License v3.0](https://github.com/Rabbit-Company/Passky-Main-Website/blob/main/LICENSE).
