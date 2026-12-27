const express = require('express');

function validateTask(req, res, next) {
  const body = req.body;
  if (!body || Array.isArray(body) || typeof body !== 'object' ||
      !Object.keys(body).length ||
      Object.keys(body).some(key => !['title', 'description', 'completed'].includes(key))) {
    return res.status(400).json({ error: 'Invalid task fields' });
  }
  if (req.method === 'POST' || Object.hasOwn(body, 'title')) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 200) {
      return res.status(400).json({ error: 'Title must contain 1 to 200 characters' });
    }
    body.title = body.title.trim();
  }
  if ('description' in body &&
      (typeof body.description !== 'string' || body.description.length > 5000)) {
    return res.status(400).json({ error: 'Description must be a string up to 5000 characters' });
  }
  if ('completed' in body && typeof body.completed !== 'boolean') {
    return res.status(400).json({ error: 'Completed must be a boolean' });
  }
  next();
}

module.exports = function createApp(tasks) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));
  app.param('id', (req, res, next, id) => {
    if (!/^[a-f0-9]{24}$/i.test(id)) {
      return res.status(400).json({ error: 'Invalid task ID' });
    }
    next();
  });

  app.post('/api/tasks', validateTask, async (req, res) => {
    res.status(201).json(await tasks.create(req.body));
  });

  app.get('/api/tasks', async (req, res) => {
    const query = req.query;
    if (Object.keys(query).some(key => key !== 'completed') ||
        ![undefined, 'true', 'false'].includes(query.completed)) {
      return res.status(400).json({ error: 'Invalid task filter' });
    }
    const filter = query.completed === undefined ? {} : { completed: query.completed === 'true' };
    res.json(await tasks.list(filter));
  });

  app.patch('/api/tasks/:id', validateTask, async (req, res) => {
    const task = await tasks.update(req.params.id, req.body);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  });

  app.delete('/api/tasks/:id', async (req, res) => {
    const task = await tasks.remove(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.status(204).end();
  });

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid task' });
    }
    if (Number.isInteger(err.status) && err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({ error: 'Invalid request' });
    }
    res.status(500).json({ error: 'Internal server error' });
  });
  return app;
};
