import { test } from "node:test";
import assert from "node:assert/strict";
import {
  activeNavPath,
  parseAppRoute,
  jobLink,
} from "../src/domain/navigation.ts";
test("job flows preserve their entry section and progress belongs to applications", () => {
  assert.equal(activeNavPath("/jobs/beans"), "/jobs");
  for (const step of ["", "confirm", "success"])
    assert.equal(
      activeNavPath(jobLink("beans", step, true).slice(1)),
      "/applications",
    );
  assert.equal(activeNavPath("/jobs/beans/success"), "/applications");
  assert.equal(activeNavPath("/jobs/beans/confirm"), "/jobs");
  assert.equal(
    parseAppRoute("/jobs/beans?from=applications").parts[2],
    "beans",
  );
  assert.equal(activeNavPath("/jobs/beans?from=unknown"), "/jobs");
});
test("all primary sections resolve to a single parent including nested role pages", () => {
  for (const [route, tab] of [
    ["/applications", "/applications"],
    ["/preferences", "/preferences"],
    ["/invite", "/invite"],
    ["/community", "/community"],
    ["/community/members", "/community/members"],
    ["/employers/beans", "/employers"],
    ["/employer/new", "/employer"],
    ["/become-employer", "/employers"],
    ["/profile", null],
    ["/", null],
  ])
    assert.equal(activeNavPath(route!), tab);
});
