/** Remembers which invite link to return to after signing in. */
export const RETURN_COOKIE = "return_to";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export const isMatchId = (value: string) => UUID.test(value);

export const matchPath = (id: string) => `/play/${id}`;

export const isMatchPath = (path: string | undefined): path is string =>
  path !== undefined && path.startsWith("/play/") && isMatchId(path.slice(6));
