/** An error whose message is safe to show to the user. */
export class UserFacingError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
