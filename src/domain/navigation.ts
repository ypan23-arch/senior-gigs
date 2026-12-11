export function parseAppRoute(route: string) {
  const [raw, query = ""] = route.split("?");
  const path = raw.replace(/\/$/, "") || "/";
  return {
    path,
    parts: path.split("/"),
    fromApplications: new URLSearchParams(query).get("from") === "applications",
  };
}
export function activeNavPath(route: string): string | null {
  const { path, parts, fromApplications } = parseAppRoute(route);
  const section = parts[1];
  if (section === "community")
    return parts[2] === "members" ? "/community/members" : "/community";
  if (section === "employer") return "/employer";
  if (section === "employers" || section === "become-employer")
    return "/employers";
  if (section === "jobs")
    return parts[2] && (parts[3] === "success" || fromApplications)
      ? "/applications"
      : "/jobs";
  return ["/applications", "/preferences", "/invite"].includes(path)
    ? path
    : null;
}
export function jobLink(id: string, step = "", fromApplications = false) {
  return `#/jobs/${encodeURIComponent(id)}${step ? "/" + step : ""}${fromApplications ? "?from=applications" : ""}`;
}
