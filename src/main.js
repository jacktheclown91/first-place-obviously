import { App } from './app/App.js';

const app = new App({
  documentRef: document,
  windowRef: window,
});

window.__SKG_APP__ = app;

app.start().catch((error) => {
  console.error('Application failed to start.', error);
  document.body.innerHTML = `
    <main style="padding:24px;font-family:system-ui;background:#0b1014;color:#fff;min-height:100vh">
      <h1>Startup failed</h1>
      <p>The project shell could not start. Open the browser console for details.</p>
    </main>`;
});
