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

    /**
     * The page to reopen: {@code last} if it is on the site, otherwise {@code home}; any earlier "back"
     * reason and any #fragment are dropped, then {@code reason} is added (when not null).
     */
    static String reopen(String last, String home, String host, String reason) {
        String url = onSite(last, host) ? last : home;
        int hash = url.indexOf('#');
        if (hash >= 0) url = url.substring(0, hash);
        int mark = url.indexOf('?');
        String path = mark < 0 ? url : url.substring(0, mark);
        StringBuilder query = new StringBuilder();
        if (mark >= 0) {
            for (String part : url.substring(mark + 1).split("&")) {
                if (part.isEmpty() || part.equals("back") || part.startsWith("back=")) continue;
                query.append(query.length() == 0 ? "" : "&").append(part);
            }
        }
        if (reason != null) query.append(query.length() == 0 ? "" : "&").append("back=").append(reason);
        return query.length() == 0 ? path : path + "?" + query;
    }
}
