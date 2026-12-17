# Password Fields for Espanso

On macOS, [Espanso](https://espanso.org) cannot expand triggers in password fields. macOS turns on
[Secure Input](https://espanso.org/docs/troubleshooting/secure-input) there, which hides your keystrokes from other apps.

This Chrome extension expands the triggers inside the page instead. Type `:pass` in a hidden field and it becomes
your replacement text. The field stays hidden.

This is an unofficial project. It is not affiliated with Espanso.

## Install

You need macOS, Google Chrome, Espanso in `/Applications`, and the Xcode Command Line Tools (`xcode-select --install`).

1. Clone this repository and run `./install.sh`. It installs the local helper that reads your Espanso matches.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension` folder.
4. Reload any tabs that were already open.

For another Chromium browser, pass its user data directory to `install.sh`. Only Google Chrome is tested.

## What works

- Password fields on `https` pages and on `localhost`. Plain `http` pages are excluded, because they send passwords unencrypted.
- Static, single-line replacements. Matches with variables, forms, scripts, or line breaks are ignored.
- Visible fields are left to Espanso.

It does not work in native apps, macOS password prompts, or Terminal.

## Security

- Espanso stores replacements as plain text. Any program that runs as your user can read them. A password manager is safer.
- The extension does not check the domain. If you type a password trigger on a phishing page, that page gets the password.
- The helper returns any static Espanso replacement that the extension asks for. An attacker who takes control of a
  Chrome page process could use this to read them.
- Page scripts cannot start an expansion. Only real typing can.

See [PRIVACY.md](PRIVACY.md) for data handling.

## Uninstall

Remove the extension in Chrome, then delete:

- `~/Library/Application Support/espanso-password-fields`
- `~/Library/Application Support/Google/Chrome/NativeMessagingHosts/io.github.brow1998.espanso_password_fields.json`

## Development

`node test.mjs` runs the tests (Node 22 or later) in a temporary Chrome profile with fake passwords.
`./package.sh` builds the Chrome Web Store package.

## License

[MIT](LICENSE)
