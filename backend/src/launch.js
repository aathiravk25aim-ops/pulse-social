// Opens the app in its own window (Chrome/Edge "app mode") so it feels like a desktop app.
// Falls back to the default browser. Only used by the one-click launchers (AUTO_OPEN=1).
const { exec } = require('child_process');

module.exports = function openApp(url) {
  const p = process.platform;
  const tries =
    p === 'win32'
      ? [`start "" msedge --app=${url}`, `start "" chrome --app=${url}`, `start "" ${url}`]
      : p === 'darwin'
      ? [`open -na "Google Chrome" --args --app=${url}`, `open -na "Microsoft Edge" --args --app=${url}`, `open ${url}`]
      : [`google-chrome --app=${url}`, `chromium --app=${url}`, `chromium-browser --app=${url}`, `xdg-open ${url}`];
  (function next(i) {
    if (i >= tries.length) return;
    exec(tries[i], (err) => err && next(i + 1));
  })(0);
};
