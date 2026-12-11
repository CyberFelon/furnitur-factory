// Photos for the built-in rooms live in client/public/images/rooms/<slug>.jpg.
// Rooms added later in the admin panel simply show without a photo.
const ROOMS_WITH_PHOTOS = new Set([
  'living-room', 'bedroom', 'guest-room', 'kids-room', 'kitchen', 'dining-room', 'office', 'bathroom',
]);

export const roomImage = (slug) => (ROOMS_WITH_PHOTOS.has(slug) ? `/images/rooms/${slug}.jpg` : null);

// Rooms highlighted on the home page, in this order (skipped if deleted in the admin panel).
export const FEATURED_ROOMS = ['living-room', 'dining-room', 'bedroom', 'office'];
