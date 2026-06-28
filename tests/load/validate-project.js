import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * NFR-PER-002 — Quote validation p95 ≤ 3s (requires seeded project).
 * Run: k6 run tests/load/validate-project.js -e API_URL=... -e AUTH_TOKEN=... -e PROJECT_ID=...
 */
export const options = {
  vus: 10,
  duration: '20s',
  thresholds: {
    http_req_duration: ['p(95)<3000'],
    http_req_failed: ['rate<0.05'],
  },
};

const apiUrl = __ENV.API_URL || 'http://localhost:3001';
const token = __ENV.AUTH_TOKEN;
const projectId = __ENV.PROJECT_ID;

export default function () {
  if (!token || !projectId) {
    throw new Error('AUTH_TOKEN and PROJECT_ID are required');
  }

  const res = http.post(
    `${apiUrl}/v1/projects/${projectId}/validate`,
    null,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  check(res, { 'validate ok': (r) => r.status === 200 });
  sleep(0.5);
}
