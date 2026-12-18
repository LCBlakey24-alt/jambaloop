package com.rookiequest.jambaloop;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Jambaloop on a Fire TV: the website, full screen, as the TV everyone watches.
 * The game itself runs on the website. Native changes still need a new package, and material web
 * changes must remain consistent with the store listing, privacy information and content rating.
 * ?tv tells the site this screen is the TV; it then lays the page out at 1280 wide (the size the
 * TV screens are designed for) and the WebView scales it to fit the television.
 *
 * Staying steady on a small stick:
 * - The app never restarts itself when the TV, the remote or the display changes (configChanges in the
 *   manifest).
 * - If Fire OS stops the page's engine to free memory, the app opens a fresh page at the Jambaloop page
 *   the TV was showing, instead of closing. A fresh page has no session storage, so the site keeps this
 *   TV's room for the app (public/room-session.js) and goes straight back to it. PageRecovery limits how
 *   often that happens by itself, so a page that keeps running out of memory cannot reload in a loop.
 * - If Fire OS closes the app in the background, only the last page address is saved (not the whole page
 *   history, which can be too large to save and can fail to restore), and the app reopens that page.
 *
 * Opening (13 December 2026): the window background is the launch screen (the logo on navy, the same picture
 * as the website's own splash), and the page engine starts with a see-through background, so the logo shows
 * from the first moment, through a slow server start, until the page paints its own identical splash on top.
 * The app asks the page whether it has painted yet (evaluateJavascript; still no JavaScript bridge into the
 * app) and also ends it when the page finishes loading or a notice is shown. Then the page engine and window
 * go back to plain navy and the launch picture is let go.
 */
public class MainActivity extends Activity {
    private static final String HOST = BuildConfig.JAMBALOOP_HOST;
    private static final String HOME = BuildConfig.JAMBALOOP_ORIGIN + "/?tv";
    private static final String SAVED_PAGE = "jambaloop.page";
    private static final int BACKGROUND = Color.parseColor("#101226");
    private static final String OFFLINE = noticePage("Jambaloop can't reach the internet",
            "Check the Fire TV is online, then press OK to try again.");
    private static final String STOPPED = noticePage("Jambaloop had to stop",
            "The TV ran short of memory a few times in a row. The room stays open for the phones: press OK to go back to it.");

    /** How often the app asks whether the Jambaloop page has painted, while the launch screen is up. */
    private static final long LAUNCH_CHECK_MS = 750;
    private static final String PAINTED_SCRIPT = "(function(){return location.hostname==='" + HOST + "'"
            + "&&!!(window.performance&&performance.getEntriesByName)"
            + "&&performance.getEntriesByName('first-paint').length>0})()";

    private final PageRecovery recovery = new PageRecovery();
    private WebView web;
    /** The launch picture is still the window background, showing through the page engine until it paints. */
    private boolean launchScreen = true;
    private final Handler launch = new Handler(Looper.getMainLooper());
    private final Runnable launchCheck = new Runnable() {
        @Override
        public void run() {
            checkLaunchPainted();
        }
    };
    /** The last Jambaloop page shown: where the app goes back to after its page engine stops. */
    private String lastPage = HOME;
    /** A notice (offline, or had to stop) is on screen: OK opens the last page again. */
    private boolean notice;
    /** The Jambaloop page now loading failed. Its late "finished" call must not switch OK off on the notice. */
    private boolean loadFailed;
    /** Invalidates a late JavaScript reply after a newer Back press or page replacement. */
    private int backRequest;
    private static final String BACK_SCRIPT = "(function(){"
            + "var handled=document.createEvent('Event');"
            + "handled.initEvent('jambaloop-native-back',true,true);"
            + "if(!window.dispatchEvent(handled))return true;"
            + "var dialogs=document.querySelectorAll('dialog[open]');"
            + "var dialog=dialogs.length?dialogs[dialogs.length-1]:null;"
            + "if(!dialog||typeof dialog.close!=='function')return false;"
            + "var cancel=document.createEvent('Event');cancel.initEvent('cancel',false,true);"
            + "if(dialog.dispatchEvent(cancel))dialog.close();"
            + "return true;})()";

    private static String noticePage(String title, String line) {
        return "<html><body style=\"margin:0;background:#101226;color:#fff;font-family:sans-serif;"
                + "display:flex;align-items:center;justify-content:center;height:100vh;text-align:center\"><div>"
                + "<h1 style=\"font-size:48px;margin:0 0 16px\">" + title + "</h1>"
                + "<p style=\"font-size:26px;opacity:.8;max-width:900px;margin:0 auto\">" + line + "</p>"
                + "</div></body></html>";
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // The theme's window background is the launch screen: leave it showing (no plain colour over it).
        web = buildWebView();
        setContentView(web);
        // Reopened after Fire OS closed the app in the background: go back to the page it was showing.
        String saved = state == null ? null : state.getString(SAVED_PAGE);
        if (PageRecovery.onSite(saved, HOST)) {
            lastPage = saved;
            web.loadUrl(PageRecovery.reopen(saved, HOME, HOST, "restore"));
        } else {
            web.loadUrl(HOME);
        }
        web.requestFocus();
        hideSystemBars();
        launch.postDelayed(launchCheck, LAUNCH_CHECK_MS);
    }

    /** Has the Jambaloop page painted (its splash is the first thing in it)? If so the launch screen can go. */
    private void checkLaunchPainted() {
        if (!launchScreen || isFinishing() || web == null) return;
        final WebView page = web;
        try {
            page.evaluateJavascript(PAINTED_SCRIPT, painted -> {
                if (page != web || !launchScreen) return;
                if ("true".equals(painted)) endLaunchScreen();
                else launch.postDelayed(launchCheck, LAUNCH_CHECK_MS);
            });
        } catch (IllegalStateException stoppedPage) {
            endLaunchScreen();
        }
    }

    /** The page has drawn: back to plain navy behind it, and the launch picture is let go. */
    private void endLaunchScreen() {
        launch.removeCallbacks(launchCheck);
        if (!launchScreen) return;
        launchScreen = false;
        if (web != null) web.setBackgroundColor(BACKGROUND);
        getWindow().setBackgroundDrawable(new ColorDrawable(BACKGROUND));
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView buildWebView() {
        WebView view = new WebView(this);
        // See-through while the launch screen is up: until the page paints, the logo behind it shows, not a
        // plain navy screen.
        view.setBackgroundColor(launchScreen ? Color.TRANSPARENT : BACKGROUND);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        // Music, voices and sound effects play without anyone touching the screen first.
        settings.setMediaPlaybackRequiresUserGesture(false);
        // Honour the page's own width (1280 on a TV) and fit it to the screen.
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setUserAgentString(settings.getUserAgentString() + " JambaloopTV/" + BuildConfig.VERSION_NAME);

        view.setWebChromeClient(new WebChromeClient());
        view.setWebViewClient(new WebViewClient() {
            // Stay on Jambaloop: links anywhere else are not opened inside the app.
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return !PageRecovery.onSite(url, HOST);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                return !PageRecovery.onSite(request.getUrl().toString(), HOST);
            }

            @Override
            public void onPageStarted(WebView v, String url, Bitmap favicon) {
                if (v == web && PageRecovery.onSite(url, HOST)) loadFailed = false;
            }

            @Override
            public void onReceivedError(WebView v, int code, String description, String url) {
                if (v != web) return;
                loadFailed = true;
                showNotice(OFFLINE);
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest request, WebResourceError error) {
                if (v != web || Build.VERSION.SDK_INT < 21 || !request.isForMainFrame()) return;
                loadFailed = true;
                showNotice(OFFLINE);
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                if (v != web || loadFailed) return;
                // Loaded, so painted: the launch screen can go if the check has not already ended it.
                endLaunchScreen();
                if (PageRecovery.onSite(url, HOST)) {
                    notice = false;
                    lastPage = url;
                }
            }

            // The site moves between screens without loading a new page (history.replaceState): keep up.
            @Override
            public void doUpdateVisitedHistory(WebView v, String url, boolean isReload) {
                if (v == web && PageRecovery.onSite(url, HOST)) lastPage = url;
            }

            // Fire OS can stop the page's engine to free memory. Without this the whole app would close.
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
                if (v != web) return true;
                replacePage(recovery.engineStopped(SystemClock.elapsedRealtime()));
                return true;
            }
        });
        view.setFocusable(true);
        view.setFocusableInTouchMode(true);
        return view;
    }

    /** The stopped page engine cannot be reused: swap in a fresh page, then reopen the last page or say why not. */
    private void replacePage(boolean reopen) {
        backRequest++;
        WebView dead = web;
        web = buildWebView();
        setContentView(web);
        if (dead != null) dead.destroy();
        if (reopen) web.loadUrl(PageRecovery.reopen(lastPage, HOME, HOST, "engine"));
        else showNotice(STOPPED);
        web.requestFocus();
        hideSystemBars();
    }

    private void showNotice(String html) {
        endLaunchScreen();
        notice = true;
        web.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
    }

    private void hideSystemBars() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        // On the "can't reach the internet" or "had to stop" notice, OK opens the last page again.
        if (notice && (keyCode == KeyEvent.KEYCODE_DPAD_CENTER || keyCode == KeyEvent.KEYCODE_ENTER)) {
            notice = false;
            recovery.reset();
            web.loadUrl(PageRecovery.reopen(lastPage, HOME, HOST, "retry"));
            return true;
        }
        // The remote's menu button takes you back to the Jambaloop home screen.
        if (keyCode == KeyEvent.KEYCODE_MENU) {
            web.loadUrl(HOME);
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public void onBackPressed() {
        if (notice || !PageRecovery.onSite(web.getUrl(), HOST)) {
            nativeBack();
            return;
        }
        final WebView page = web;
        final int request = ++backRequest;
        // Web dialogs get the same cancellable close request as Escape in a browser. Closing a guide
        // also runs the website's close listener, which stops its soundtrack. No native JS bridge is exposed.
        final Runnable fallback = () -> {
            if (request != backRequest || page != web || isFinishing()) return;
            backRequest++;
            nativeBack();
        };
        // A stalled renderer must never trap the remote's Back button.
        page.postDelayed(fallback, 750);
        try {
            page.evaluateJavascript(BACK_SCRIPT, handled -> {
                if (request != backRequest || page != web || isFinishing()) return;
                page.removeCallbacks(fallback);
                backRequest++;
                if (!"true".equals(handled)) nativeBack();
            });
        } catch (IllegalStateException stoppedPage) {
            fallback.run();
        }
    }

    private void nativeBack() {
        if (!notice && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        state.putString(SAVED_PAGE, lastPage);
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        hideSystemBars();
    }

    @Override
    protected void onDestroy() {
        backRequest++;
        launch.removeCallbacks(launchCheck);
        web.destroy();
        super.onDestroy();
    }
}
