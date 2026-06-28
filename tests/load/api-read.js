import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * NFR-PER-004 — API read endpoints p95 ≤ 500ms (50 VUs, localhost).
 * Run: k6 run tests/load/api-read.js -e API_URL=http://localhost:3001 -e AUTH_TOKEN=<token>
 */
export const options = {
  vus: 50,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

const apiUrl = __ENV.API_URL || 'http://localhost:3001';
const token = __ENV.AUTH_TOKEN;

export default function () {
  if (!token) {
    throw new Error('AUTH_TOKEN environment variable is required');
  }

  const headers = { Authorization: `Bearer ${token}` };
  const health = http.get(`${apiUrl}/health`);
  check(health, { 'health ok': (r) => r.status === 200 });

  const projects = http.get(`${apiUrl}/v1/projects`, { headers });
  check(projects, { 'projects ok': (r) => r.status === 200 });

  sleep(0.2);
}
