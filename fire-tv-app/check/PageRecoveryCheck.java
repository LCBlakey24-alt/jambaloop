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

        // Where the page reopens.
        same(PageRecovery.reopen(HOME, HOME, HOST, "engine"), HOME + "&back=engine", "the home screen");
        same(PageRecovery.reopen(HOME + "&back=engine", HOME, HOST, "engine"), HOME + "&back=engine", "a reason is never repeated");
        same(PageRecovery.reopen("https://" + HOST + "/marble-preview/room.html?room=123456", HOME, HOST, "engine"),
                "https://" + HOST + "/marble-preview/room.html?room=123456&back=engine", "the Marble Race room");
        same(PageRecovery.reopen("https://" + HOST + "/", HOME, HOST, "restore"), "https://" + HOST + "/?back=restore", "a page without a query");
        same(PageRecovery.reopen("https://" + HOST + "/?tv&back=retry#top", HOME, HOST, "restore"), HOME + "&back=restore", "a fragment and an old reason are dropped");
        same(PageRecovery.reopen("https://" + HOST + "/?tv", HOME, HOST, null), HOME, "no reason, no change");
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
