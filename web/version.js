// The section AMBIL comes in two versions, until the user has chosen one: the pile you take from by hand, and with `?capit`
// in the address a claw machine. Whatever only one of them needs asks for CAPIT, so the other can be taken out by it.
export const CAPIT = new URLSearchParams(globalThis.location?.search).has("capit");
