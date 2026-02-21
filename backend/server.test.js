const request = require('supertest');
const app = require('./server');
const db = require('./database');

describe('Server', () => {
  beforeAll(async () => {
    await db.init();
    // Clear test data
    db.db.exec('DELETE FROM kv_pairs');
  });

  afterAll(() => {
    // Clean up
    db.db.exec('DELETE FROM kv_pairs');
  });

  it('should store a key-value pair', async () => {
    const response = await request(app)
      .post('/store/foo')
      .send({ value: 'bar' });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Key-value pair stored successfully');
  });

  it('should retrieve a value for a given key', async () => {
    const response = await request(app)
      .get('/store/foo');

    expect(response.status).toBe(200);
    expect(response.body.value).toBe('bar');
  });

  it('should return an error if key is not found', async () => {
    const response = await request(app)
      .get('/store/non-existent-key');

    expect(response.status).toBe(404);
    expect(response.body.error).toBe('Key not found');
  });

  it('should update a value for a given key', async () => {
    const response = await request(app)
      .put('/store/foo')
      .send({ value: 'baz' });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Value for key 'foo' set to 'baz'");
  });

  it('should delete a key-value pair', async () => {
    const response = await request(app)
      .delete('/store/foo');

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Key-value pair deleted successfully');
  });
});