// Why something is not done. `reason` is one of: invalid, forbidden, unknown, conflict, busy, full.
export class Refusal extends Error {
  constructor(reason, message = reason) {
    super(message);
    this.reason = reason;
  }
}
