const DEFAULT_GRID_GAP = 2;
const DEFAULT_MIN_CARD_WIDTH = 220;

/**
 * Keep the common comparison sets visually balanced instead of allowing
 * auto-fill to leave a single card aligned to the left of the last row.
 * Desktop caps at three columns so images stay large enough to inspect.
 */
export function getPreferredMultiGridColumns(imageCount: number) {
  if (imageCount <= 0) {
    return 1;
  }

  if (imageCount <= 3) {
    return imageCount;
  }

  if (imageCount === 4) {
    return 2;
  }

  return 3;
}

/**
 * The minimum width makes cards wrap on narrow viewers. The grid keeps every
 * row aligned, so a partial final row stays at the start of the row.
 */
export function getResponsiveMultiGridColumns(
  imageCount: number,
  containerWidth: number,
  gap = DEFAULT_GRID_GAP,
  minCardWidth = DEFAULT_MIN_CARD_WIDTH,
) {
  const preferredColumns = getPreferredMultiGridColumns(imageCount);

  if (containerWidth <= 0) {
    return preferredColumns;
  }

  const availableWidth = Math.max(0, containerWidth - gap * 2);
  const fittingColumns = Math.max(
    1,
    Math.floor((availableWidth + gap) / (minCardWidth + gap)),
  );

  return Math.min(preferredColumns, fittingColumns);
}
