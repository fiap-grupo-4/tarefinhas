/** Whether `getUser` failed because there is no usable session, rather than failing to tell. */
export function isSignedOut(error: { name?: string; status?: number | undefined }): boolean {
  return error.name === 'AuthSessionMissingError' || error.status === 401 || error.status === 403;
}
