// Prywatne pliki użytkownika trafiają do katalogu:
// mp/private/<app_id>/app-users/<user_id>/<nazwa_pliku>
// Do integracji AI dopuszczamy wyłącznie pliki z katalogu wywołującego.
export const ownsPrivateFile = (userId, uri) => {
  if (!userId || typeof uri !== "string") return false;
  const match = /^mp\/private\/[^/]+\/app-users\/([^/]+)\/[^/]+$/.exec(uri);
  return !!match && match[1] === userId;
};