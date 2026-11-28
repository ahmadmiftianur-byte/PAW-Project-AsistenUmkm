import { afterEach, vi } from 'vitest';
// CommonJS modules share these exact objects with Express controllers/models.
// Block real network calls before importing app.js in any test file.
process.env.DB_HOST = '127.0.0.1';
process.env.DB_PORT = '1';
process.env.DB_NAME = 'sahabat_test_mock';
process.env.DB_USER = 'testing';
const db = require('../../config/database');
const { GoogleGenerativeAI } = require('@google/generative-ai');
function blocked() { throw new Error('Test harus menyediakan mock database atau Gemini.'); }
db.query = blocked;
GoogleGenerativeAI.prototype.getGenerativeModel = blocked;

afterEach(() => {
  vi.restoreAllMocks();
  db.query = blocked;
  GoogleGenerativeAI.prototype.getGenerativeModel = blocked;

});
