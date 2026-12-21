package com.rookiequest.jambaloop;

/**
 * A plain-Java check of PageRecovery (no Android needed): run by .github/workflows/fire-tv-app.yml with
 *   javac -d build/check app/src/main/java/com/rookiequest/jambaloop/PageRecovery.java check/PageRecoveryCheck.java
 *   java -cp build/check com.rookiequest.jambaloop.PageRecoveryCheck
 */
public final class PageRecoveryCheck {
    private static final String HOST = "jambaloop-family-test.onrender.com";
    private static final String HOME = "https://" + HOST + "/?tv";
    private static int checks;

    private static void same(Object actual, Object expected, String what) {
        checks++;
        if (expected == null ? actual != null : !expected.equals(actual)) {
            throw new AssertionError(what + ": expected " + expected + ", got " + actual);
        }
    }

    public static void main(String[] args) {
        // The page reopens by itself twice in three minutes; the third stop shows the notice.
        PageRecovery recovery = new PageRecovery();
        same(recovery.engineStopped(1_000), true, "first stop reopens");
        same(recovery.engineStopped(61_000), true, "second stop reopens");
        same(recovery.engineStopped(121_000), false, "third stop in three minutes shows the notice");
        same(recovery.engineStopped(125_000), false, "and keeps showing it while stops keep coming");
        // OK on the notice starts counting again.
        recovery.reset();
        same(recovery.engineStopped(130_000), true, "after OK the page reopens again");
        // Stops spread out over a long evening never add up to the limit.
        PageRecovery evening = new PageRecovery();
        for (long minute = 0; minute < 600; minute += 2) {
            same(evening.engineStopped(minute * 60_000), true, "a stop every two minutes reopens (minute " + minute + ")");
        }
        // A clock that goes backwards (a reboot of the counter) never leaves an old stop counted forever.
        PageRecovery odd = new PageRecovery();
        odd.engineStopped(500_000);
        odd.engineStopped(510_000);
        same(odd.engineStopped(1_000), true, "a time before the earlier stops is counted fresh");

        // Delayed callbacks cannot navigate away from a newer page, retry panel or focused dialog.
        int handled = recovery.beginBack();
        same(recovery.finishBack(handled), true, "the first Back response is accepted");
        same(recovery.finishBack(handled), false, "the matching timeout cannot also act");
        int previous = recovery.beginBack();
        int current = recovery.beginBack();
        same(recovery.finishBack(previous), false, "a second press supersedes the first");
        same(recovery.finishBack(current), true, "only the latest press navigates");
        int stale = recovery.beginBack();
        recovery.cancelBack();
        same(recovery.finishBack(stale), false, "navigation or lost focus cancels the callback");

        // HTTP errors from media, API calls and other subresources are handled by the game.
        same(PageRecovery.documentFailed(false, 404), false, "a missing picture does not stop play");
        same(PageRecovery.documentFailed(false, 503), false, "the game can reconnect its stream");
        same(PageRecovery.documentFailed(true, 304), false, "a cached main page is still fine");
        same(PageRecovery.documentFailed(true, 404), true, "missing game page offers recovery");
        same(PageRecovery.documentFailed(true, 503), true, "a service outage offers recovery");

        // Where the page reopens.
        same(PageRecovery.reopen(HOME, HOME, HOST, "engine"), HOME + "&back=engine", "the home screen");
        same(PageRecovery.reopen(HOME + "&back=engine", HOME, HOST, "engine"), HOME + "&back=engine", "a reason is never repeated");
        same(PageRecovery.reopen("https://" + HOST + "/marble-preview/room.html?room=123456", HOME, HOST, "engine"),
                "https://" + HOST + "/marble-preview/room.html?room=123456&back=engine", "the Marble Race room");
        same(PageRecovery.reopen("https://" + HOST + "/", HOME, HOST, "restore"), "https://" + HOST + "/?back=restore", "a page without a query");
        same(PageRecovery.reopen("https://" + HOST + "/?tv&back=retry#top", HOME, HOST, "restore"), HOME + "&back=restore", "a fragment and an old reason are dropped");
        same(PageRecovery.reopen("https://" + HOST + "/?tv", HOME, HOST, null), HOME, "no reason, no change");
        // Navigation to a first-party page does not make it a suitable automatic relaunch target.
        String origin = "https://" + HOST;
        String room = origin + "/marble-preview/room.html?room=123456";
        same(PageRecovery.reopen(room + "&back=engine#results", HOME, HOST, "retry"),
                room + "&back=retry", "retry keeps only the room code and current reason");
        same(PageRecovery.reopen(HOME + "&key=private#room", HOME, HOST, null), HOME,
                "do not persist unrelated query parameters");
        for (String path : new String[] { "/api/status", "/tv.apk", "/privacy.html", "/?phone",
                "/marble-preview/room.html", "/marble-preview/room.html?room=12",
                "/marble-preview/room.html?room=123456&room=654321", "/marble-preview/room.html?room=123456%3F",
                "/marble-preview/room.html?room=000000", "/marble-preview/room.html?room=123456&key=private" }) {
            same(PageRecovery.reopen(origin + path, HOME, HOST, "restore"), HOME + "&back=restore",
                    "only known TV destinations are restored after " + path);
        }
        // Never another site, a look-alike host or the app's own notice pages.
        for (String other : new String[] { null, "", "about:blank", "data:text/html,hi", "http://" + HOST + "/?tv",
                "https://" + HOST + ".evil.example/?tv", "https://evil.example/?u=https://" + HOST + "/", "https://evil.example@" + HOST }) {
            same(PageRecovery.reopen(other, HOME, HOST, "engine"), HOME + "&back=engine", "falls back to home for " + other);
        }
        same(PageRecovery.onSite("https://" + HOST + "?tv", HOST), true, "the bare host with a query is on the site");
        same(PageRecovery.onSite("https://" + HOST + ":8443/", HOST), false, "another port is not");
        System.out.println("PASS: PageRecovery (" + checks + " checks)");
    }
}
