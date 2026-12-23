// When a finger on a gorengan picks it up instead of scrolling the page. No browser globals here.
export const REST = 220; // ms of resting on a piece that picks it up, in the menu and the chilli section
export const QUICK_REST = 150; // the same in the wok and at the pile
// A quick swipe slants by up to some 50 degrees, so only one that is flatter than that pulls the piece.
export const isPull = (dx, dy) => Math.abs(dx) > 1.3 * Math.abs(dy);
