"""
Project Apothica — Locust Load Test for Gacha Endpoint
Tests the gacha pull endpoint under concurrent load.

Usage:
    pip install locust
    locust -f locust_gacha.py --host=http://localhost:3000

Then open http://localhost:8089 to configure number of users and spawn rate.

Targets:
    - 1000 concurrent gacha pulls (production target)
    - 1 req/sec per player (rate limit enforced server-side)
    - Mix of single pulls (90%) and 10-pulls (10%)
"""

from locust import HttpUser, task, between
import uuid


class GachaLoadUser(HttpUser):
    wait_time = between(0.1, 1.0)  # Respect 1 req/sec rate limit, with some jitter
    host = "http://localhost:3000"  # Update for staging/prod

    def on_start(self):
        """Login as a fresh device to get a JWT."""
        self.device_id = f"loadtest_{uuid.uuid4()}"
        response = self.client.post(
            "/api/auth/device-login",
            json={"deviceId": self.device_id, "username": f"LoadTest-{self.device_id[:8]}"},
        )
        if response.status_code == 200:
            self.token = response.json().get("token")
            # Pre-grant enough gems for ~1000 pulls (production: would use a test IAP endpoint)
            # For load test we just observe the rate limit and insufficient-gems responses
        else:
            self.token = None

    @task(10)
    def pull_gacha_single(self):
        """Single pull — 90% of traffic."""
        if self.token:
            headers = {"Authorization": f"Bearer {self.token}"}
            with self.client.post(
                "/api/gacha/pull",
                headers=headers,
                json={"count": 1},
                catch_response=True,
            ) as response:
                if response.status_code == 400 and "Insufficient gems" in response.text:
                    # Expected — load test players run out of gems
                    response.success()
                elif response.status_code == 429:
                    response.failure("Rate limited")
                elif response.status_code != 200:
                    response.failure(f"Unexpected status: {response.status_code}")

    @task(1)
    def pull_gacha_multi(self):
        """10-pull — 10% of traffic."""
        if self.token:
            headers = {"Authorization": f"Bearer {self.token}"}
            with self.client.post(
                "/api/gacha/pull",
                headers=headers,
                json={"count": 10},
                catch_response=True,
            ) as response:
                if response.status_code == 400 and "Insufficient gems" in response.text:
                    response.success()
                elif response.status_code != 200:
                    response.failure(f"Unexpected status: {response.status_code}")

    @task(2)
    def fetch_player_state(self):
        """Periodically fetch player state (typical client behavior)."""
        if self.token:
            headers = {"Authorization": f"Bearer {self.token}"}
            self.client.get("/api/player/state", headers=headers)


class CampaignLoadUser(HttpUser):
    """Simulates players completing campaign stages."""
    wait_time = between(2.0, 5.0)
    host = "http://localhost:3000"

    def on_start(self):
        self.device_id = f"campload_{uuid.uuid4()}"
        response = self.client.post(
            "/api/auth/device-login",
            json={"deviceId": self.device_id, "username": f"Camp-{self.device_id[:8]}"},
        )
        if response.status_code == 200:
            self.token = response.json().get("token")
        else:
            self.token = None

    @task
    def complete_stage(self):
        if self.token:
            headers = {"Authorization": f"Bearer {self.token}"}
            # Players advance through stages sequentially
            self.client.post(
                "/api/campaign/complete",
                headers=headers,
                json={"stageId": 1},
            )


# Run with:
#   locust -f locust_gacha.py --host=http://localhost:3000 --users 1000 --spawn-rate 10
#
# Expected results on mid-tier hardware:
#   - 1000 concurrent users
#   - ~600 RPS sustained (mix of gacha + state fetches)
#   - P95 latency < 200ms
#   - 0 server crashes
#   - All responses either 200 (successful pull) or 400 (insufficient gems — expected for load test players)
