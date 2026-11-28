// A player's selfie, taken with the camera or chosen from the phone, made into a square on the phone itself:
// only the finished picture is ever sent.
//
// It used to be 96 x 96 pixels. The TV draws faces in tiles up to about 200 px wide in its 1280-wide layout,
// and a 1080p TV shows that layout 1.5 times larger again, so a 96 px picture was blown up three times or
// more and looked stretched and blocky (owner report, 28 November 2026). It is now 320 x 320, made by
// halving the photo in steps (one big jump down aliases badly), at JPEG quality 0.82: about 25 KB.
export const AVATAR_SIZE = 320;
export const AVATAR_QUALITY = 0.82;

/** The largest centred square in a w x h photo. */
export function centreSquare(width, height) {
  const side = Math.min(width, height);
  return { x: (width - side) / 2, y: (height - side) / 2, side };
}

/**
 * The sizes to draw through on the way down to the avatar: never more than four times the target first
 * (so a 12-megapixel photo never needs a huge canvas), then halving, then the exact target. A photo smaller
 * than the target is used at its own size rather than blown up.
 */
export function downscaleSteps(side, target = AVATAR_SIZE) {
  const goal = Math.max(1, Math.min(Math.round(side), target));
  let size = Math.min(Math.round(side), goal * 4);
  const steps = [size];
  while (size / 2 >= goal) {
    size = Math.round(size / 2);
    steps.push(size);
  }
  if (steps.at(-1) !== goal) steps.push(goal);
  return steps;
}

function drawSquare(doc, source, sx, sy, sw, size) {
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, sx, sy, sw, sw, 0, 0, size, size);
  return canvas;
}

/** The centred square of a photo (an ImageBitmap or image), at AVATAR_SIZE or the photo's own size. */
export function squareSelfie(photo, doc = globalThis.document) {
  const { x, y, side } = centreSquare(photo.width, photo.height);
  const [first, ...rest] = downscaleSteps(side);
  let canvas = drawSquare(doc, photo, x, y, side, first);
  for (const size of rest) canvas = drawSquare(doc, canvas, 0, 0, canvas.width, size);
  return canvas;
}

/** The picture the phone sends with its join request. */
export const avatarDataUrl = canvas => canvas.toDataURL('image/jpeg', AVATAR_QUALITY);
