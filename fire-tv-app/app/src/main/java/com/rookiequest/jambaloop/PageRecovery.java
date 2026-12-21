package com.rookiequest.jambaloop;

/**
 * How the Fire TV app recovers its page, kept free of Android classes so it can be checked on its own
 * (fire-tv-app/check/PageRecoveryCheck.java, run by .github/workflows/fire-tv-app.yml).
 *
 * - Fire OS may stop the page's engine to free memory. The app opens a fresh page by itself, but only
 *   LIMIT - 1 times within WINDOW_MS. The next stop in that window shows a "Jambaloop had to stop" screen,
 *   and OK tries again. A page that keeps running out of memory cannot reload in a loop.
 * - The page it reopens is the last Jambaloop page the TV showed (the home screen, or the Marble Race room),
 *   never another site. A "back" reason is added for the TV's page-load log.
 */
final class PageRecovery {
    static final int LIMIT = 3;
    static final long WINDOW_MS = 3 * 60 * 1000;

    private final long[] stops = new long[LIMIT];
    private int count;

    // One Back press races a JavaScript response against the native timeout. Only the first
    // response to the latest press may act, and only while the same page still has focus.
    private int backSequence;

    int beginBack() {
        return ++backSequence;
    }

    void cancelBack() {
        backSequence++;
    }

    boolean finishBack(int request) {
        if (request != backSequence) return false;
        cancelBack();
        return true;
    }

    /** Note that the page engine stopped at {@code now} (milliseconds); true if the page should reopen by itself. */
    boolean engineStopped(long now) {
        int kept = 0;
        for (int i = 0; i < count; i++) {
            if (now - stops[i] < WINDOW_MS && now >= stops[i]) stops[kept++] = stops[i];
        }
        count = kept;
        if (count == LIMIT) System.arraycopy(stops, 1, stops, 0, --count);
        stops[count++] = now;
        return count < LIMIT;
    }

    /** OK was pressed on the "had to stop" screen: start counting again. */
    void reset() {
        count = 0;
    }

    /** True if {@code url} is a page on the Jambaloop site this app is allowed to show. */
    static boolean onSite(String url, String host) {
        return url != null && (url.equals("https://" + host) || url.startsWith("https://" + host + "/")
                || url.startsWith("https://" + host + "?"));
    }

    /** Only a failed document should take over the TV. A missing image or a rejected API call must not. */
    static boolean documentFailed(boolean mainFrame, int status) {
        return mainFrame && status >= 400 && status < 600;
    }

    /** Store and reopen only the destinations used by the host. A link can be safe to visit without
     *  being safe to save, replay automatically or hand to a new WebView after a restart.
     */
    static String reopen(String last, String home, String host, String reason) {
        String target = home;
        if (onSite(last, host)) {
            String origin = "https://" + host;
            int hash = last.indexOf('#');
            String route = last.substring(origin.length(), hash < 0 ? last.length() : hash);
            route = route.replaceFirst("[?&]back=(engine|restore|retry)$", "");
            // The TV clears its query on entering a room. Marble Race has its own page.
            if (route.equals("/") || route.matches("/marble-preview/room\\.html\\?room=[1-9][0-9]{5}")) {
                target = origin + route;
            }
        }
        if (reason == null) return target;
        return target + (target.contains("?") ? "&" : "?") + "back=" + reason;
    }
}
