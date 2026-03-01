import http from "k6/http";
import { check, sleep } from "k6";
import { Counter, Rate, Trend } from "k6/metrics"

const clickErrors = new Counter("click_errors");
const errorRate = new Rate("error_rate");
const clickDuration = new Trend("click_duration", true);

const LINK_ID = __ENV.LINKID || "1f289272-ecd3-4697-a828-6fa755cbe015";
const BASE_URL = __ENV.BASE_URL || "http://localhost:8080";

export const options = {
    stages: [
        { duration: '10s', target: 500 },
        { duration: '10s', target: 2000 },
        { duration: '30s', target: 5000 },
        { duration: '10s', target: 0 },
    ],
    thresholds: {
        http_req_duration: ['p(95)<200'],
        error_rate:        ['rate<0.01'],
    }
}

export default function () {
    const url = `${BASE_URL}/click/${LINK_ID}`;
    const res = http.post(url, null, {
        tags: { name: 'click_endpoint' },
        timeout: '10s',
    });
    const ok = check(res, {
        'status is 200': (r) => r.status === 200,
        'response time < 500ms': (r) => r.timings.duration < 500,
    });
    clickDuration.add(res.timings.duration);
    if (!ok) {
        clickErrors.add(1);
        errorRate.add(1);
    } else {
        errorRate.add(0);
    }
}
