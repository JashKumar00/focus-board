const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const createApp = require('../app');

const url = '/api/tasks';
const id = '0123456789abcdef01234567';

test('create, filter, edit and delete a task', async () => {
  let task;
  const api = request(createApp({
    create(data) { return task = { _id: id, completed: false, ...data }; },
    list(filter) {
      assert.deepEqual(filter, { completed: false });
      return [task];
    },
    update(key, changes) {
      assert.equal(key, id);
      return Object.assign(task, changes);
    },
    remove(key) {
      assert.equal(key, id);
      const deleted = task;
      task = null;
      return deleted;
    }
  }));
  const path = url + '/' + id;
  await api.post(url).send({ title: '  Read  ' }).expect(201);
  assert.equal(task.title, 'Read');
  await api.get(url + '?completed=false').expect(200, [task]);
  await api.patch(path).send({ completed: true }).expect(200);
  assert.deepEqual(task, { _id: id, title: 'Read', completed: true });
  await api.delete(path).expect(204);
  await api.delete(path).expect(404, { error: 'Task not found' });
});

test('reject invalid requests before storage', async () => {
  const api = request(createApp({}));
  for (const body of [{}, { title: ' ' }, { title: 1 }, { title: 'x', completed: 'false' },
    { title: 'x', $set: {} }, { title: 'x', description: null }]) {
    await api.post(url).send(body).expect(400).expect('Content-Type', /json/);
  }
  await api.patch(url + '/' + id).send({}).expect(400);
  await api.delete(url + '/bad').expect(400);
  await api.get(url + '?completed=maybe').expect(400);
  await api.post(url).type('json').send('{').expect(400, { error: 'Invalid JSON' });
});

test('hide database errors and return JSON for unknown paths', async () => {
  const api = request(createApp({ async list() { throw Error('private'); } }));
  await api.get(url).expect(500, { error: 'Internal server error' });
  await api.get('/unknown').expect(404, { error: 'Route not found' });
});
