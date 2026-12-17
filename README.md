# Password Fields for Espanso

On macOS, [Espanso](https://espanso.org) cannot expand triggers in password fields. macOS turns on
[Secure Input](https://espanso.org/docs/troubleshooting/secure-input) there, which hides your keystrokes from other apps.

This Chrome extension expands the triggers inside the page instead. Type `:pass` in a hidden field and it becomes
your replacement text. The field stays hidden.

This is an unofficial project. It is not affiliated with Espanso.

## Install

1. Clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension` folder. The import page opens.
4. Choose your Espanso match files. On macOS they are in `~/Library/Application Support/espanso/match`.
5. Reload any tabs that were already open.

Import again after you edit your Espanso files. Click the extension icon to open the import page.

## What works

- Password fields on `https` pages and on `localhost`. Plain `http` pages are excluded, because they send passwords unencrypted.
- Static, single-line replacements. Matches with variables, forms, scripts, line breaks, or `word: true` are ignored.
- Visible fields are left to Espanso.

It does not work in native apps, macOS password prompts, or Terminal.

## Security

- The extension keeps its own copy of the imported replacements, encrypted with AES-GCM. The key is non-extractable, but
  it is in the same browser profile. This does not protect you from malware that runs as your user.
- Espanso itself stores replacements as plain text. A password manager is safer.
- The extension does not check the domain. If you type a password trigger on a phishing page, that page gets the password.
- An attacker who takes control of a Chrome page process could ask the extension for the imported replacements.
- Page scripts cannot start an expansion. Only real typing can.

See [PRIVACY.md](PRIVACY.md) for data handling.

## Development

`node test.mjs` runs the tests (macOS, Node 22 or later) in a temporary Chrome profile with fake passwords.

To build the Chrome Web Store package:

```sh
(cd extension && zip -rX ../extension.zip . -x '.*')
```

## License

[MIT](LICENSE). Includes [js-yaml](https://github.com/nodeca/js-yaml) 4.3.3, also under the [MIT license](extension/vendor/js-yaml.LICENSE).
