// Spin the Wheel gives one player at a time the spin, and lets the TV or captain spin for them only after a wait
// (wheel-room.js). Tests about something else open that cover at once, so their host key can still spin, and keep the
// wheel and the result hold short.
export const quickWheel = Object.freeze({ WHEEL_COVER_MS: '1', WHEEL_SPIN_MS: '500', WHEEL_HOLD_MS: '300' });
