const { createApp } = require('./app');

function startServer(port = process.env.PORT || 5000, dependencies) {
  const app = createApp(dependencies);
  return app.listen(port, () => console.log(`Server running on port ${port}`));
}

module.exports = { createApp, startServer };
