const mongoose = require('mongoose');
const createApp = require('./app');
const tasks = require('./tasks');

async function start() {
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Invalid port');
  }
  const uri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/focus_board';
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

  await new Promise((resolve, reject) => {
    createApp(tasks).listen(port, '127.0.0.1', error => {
      if (error) return reject(error);
      console.log(`Focus Board listening on http://127.0.0.1:${port}`);
      resolve();
    });
  });
}

start().catch(async () => {
  process.exitCode = 1;
  console.error('Could not start Focus Board. Check PORT and MongoDB availability.');
  await mongoose.disconnect();
});
