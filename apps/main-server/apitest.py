import time
from locust import HttpUser, task, between, run_single_user

class HelloWorldUser(HttpUser):
    # wait_time = between(1, 5)

    @task
    def hello_world(self):
        #pid = '100000748';
        #self.client.get(f"/myunit/v1/${pid}", name="/myunit")
        #self.client.get("/")
        #
        # pid = '100072611';
        # self.client.get(f"/caseload/v2/${pid}?limit=10&skip=0", name="/caseload_v1")
        # pid = '100072611';
        # pid = '100064171';
        # self.client.get(f"/clientprofile/v1/{pid}?limit=300&skip=0", name="/clientprofile_v1")
        pid = '10263252';
        self.client.get(f"/supervisioncontact/v1/{pid}?limit=100&skip=0", name="/supervisioncontact_v1")
# if launched directly, e.g. "python3 apitest.py", not "locust -f debugging.py"
if __name__ == "__main__":
    run_single_user(HelloWorldUser)