const button = document.querySelector('#install-game');
const help = document.querySelector('#install-help');
const statusLine = document.querySelector('#offline-state');
let pending;
function installed() {
  button.hidden = true;
  help.textContent = 'ホーム画面から起動できます。';
}
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) installed();
window.addEventListener('appinstalled', installed);
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  pending = event;
  button.hidden = false;
});
button.onclick = async () => {
  if (!pending) return;
  button.hidden = true;
  await pending.prompt();
  pending = null;
};

async function registerGame() {
  if (!('serviceWorker' in navigator)) {
    statusLine.textContent = 'オフライン保存には HTTPS と対応ブラウザが必要です。';
    return;
  }
  if (['localhost', '127.0.0.1'].includes(location.hostname) && location.port === '8080') {
    statusLine.textContent = '開発用ポートでは保存を停止しています。';
    return;
  }
  const registration = await navigator.serviceWorker.register('./sw.js');
  function watch() {
    const worker = registration.installing || registration.waiting || registration.active;
    if (!worker) throw new Error('No worker');
    function report() {
      statusLine.textContent = ({
        installing: 'オフライン用に保存中です（初回約160 MB）。通信を切らずにお待ちください。',
        installed: '更新を保存しました。ゲームをすべて閉じて開き直すと反映されます。',
        activating: '保存を完了しています…',
        activated: '保存完了。オフラインで遊べます。',
        redundant: '保存できませんでした。空き容量と通信を確認して再度開いてください。'
      })[worker.state];
    }
    worker.addEventListener('statechange', report);
    report();
  }
  registration.addEventListener('updatefound', watch);
  watch();
}
registerGame().catch(() => {
  statusLine.textContent = 'オフライン保存を開始できませんでした。通信を確認して再度開いてください。';
});