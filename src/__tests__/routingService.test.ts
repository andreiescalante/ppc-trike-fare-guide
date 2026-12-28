import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchPpcRoute } from '../lib/routingService';

const ORIGIN = { lat: 9.7399, lng: 118.7359 };
const DEST = { lat: 9.7547, lng: 118.7583 };

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PPC Road Routing Service', () => {
  it('re-throws AbortError instead of silently falling back to a straight line', async () => {
    const controller = new AbortController();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        controller.abort();
        return Promise.reject(new DOMException('Aborted', 'AbortError'));
      })
    );

    await expect(fetchPpcRoute(ORIGIN, DEST, controller.signal)).rejects.toThrow();
  });

  it('fails over to the backup OSM road router if the primary endpoint fails', async () => {
    const mockFetch = vi
      .fn()
      .mockRejectedValueOnce(new Error('Primary server down'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          code: 'Ok',
          routes: [
            {
              distance: 3840,
              duration: 360,
              geometry: {
                coordinates: [
                  [118.7359, 9.7399],
                  [118.745, 9.742],
                  [118.7538, 9.747],
                  [118.7583, 9.7547],
                ],
              },
            },
          ],
        }),
      });

    vi.stubGlobal('fetch', mockFetch);

    const route = await fetchPpcRoute(ORIGIN, DEST);
    expect(route.source).toBe('osrm');
    expect(route.distanceKm).toBe(3.84);
    expect(route.coordinates.length).toBe(4);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
