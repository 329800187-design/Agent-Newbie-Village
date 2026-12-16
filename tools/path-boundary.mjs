import { posix } from "node:path";

/**
 * Resolve a URL path with a caller-selected path dialect and prove that the
 * result is still below the static server root. Keeping the dialect explicit
 * lets the unit tests exercise Windows semantics on a POSIX host.
 */
export function resolveStaticPath(root, requestPath, pathApi = posix) {
  const pathWithoutQuery = String(requestPath).split("?", 1)[0];
  const decodedPath = decodeURIComponent(pathWithoutQuery);
  const relativeRequest = decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/u, "");
  const candidate = pathApi.resolve(root, pathApi.normalize(relativeRequest));
  const relative = pathApi.relative(root, candidate);
  const escaped = relative === ".." || relative.startsWith(`..${pathApi.sep}`) || pathApi.isAbsolute(relative);
  return {
    decodedPath,
    relative,
    candidate,
    safe: !escaped,
  };
}

export function isPathWithinRoot(root, candidate, pathApi = posix) {
  const relative = pathApi.relative(root, candidate);
  return relative === "" || (relative !== ".." && !relative.startsWith(`..${pathApi.sep}`) && !pathApi.isAbsolute(relative));
}
