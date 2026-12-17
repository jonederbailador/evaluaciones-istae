const createApp = require('../src/app');

async function withServer(models, run) {
  const server = createApp(models).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await run(base); } finally { server.close(); }
}

const silenceErrors = () => { const original = console.error; console.error = () => {}; return () => { console.error = original; }; };

module.exports = { withServer, silenceErrors };
