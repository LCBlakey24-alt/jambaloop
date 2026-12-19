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
import android.text.Html;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.TextView;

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
    // Local text only. Never show a server's error body, URL or WebView diagnostic on the TV.
    private static final String OFFLINE = "<big><b>Jambaloop can’t connect</b></big><br>"
            + "Check the Fire TV’s internet connection, then try again.";
    private static final String UNAVAILABLE = "<big><b>Jambaloop couldn’t open this page</b></big><br>"
            + "Wait a moment, then try again.";
    private static final String STOPPED = "<big><b>Jambaloop had to stop</b></big><br>"
            + "The TV stopped the game several times. Try reopening it.";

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

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // The theme's window background is the launch screen: leave it showing (no plain colour over it).
        openFreshView();
        // Reopened after Fire OS closed the app in the background: go back to the page it was showing.
        String saved = state == null ? null : state.getString(SAVED_PAGE);
        if (PageRecovery.onSite(saved, HOST)) {
            lastPage = PageRecovery.reopen(saved, HOME, HOST, null);
            web.loadUrl(PageRecovery.reopen(saved, HOME, HOST, "restore"));
        } else {
            web.loadUrl(HOME);
        }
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
        // Older Fire OS WebViews can allow local files or content providers by default.
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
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
                if (v != web || notice) return;
                recovery.cancelBack();
                loadFailed = false;
                lastPage = PageRecovery.reopen(url, HOME, HOST, null);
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

            // API 23+. HTTP errors do not go through onReceivedError. Keep media, stream
            // and other subresource failures with the game, where it can recover itself.
            @Override
            public void onReceivedHttpError(WebView v, WebResourceRequest request, WebResourceResponse response) {
                if (v != web || !PageRecovery.documentFailed(request.isForMainFrame(), response.getStatusCode())) return;
                loadFailed = true;
                showNotice(UNAVAILABLE);
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                if (v != web || loadFailed) return;
                // Loaded, so painted: the launch screen can go if the check has not already ended it.
                endLaunchScreen();
                lastPage = PageRecovery.reopen(url, HOME, HOST, null);
            }

            // The site moves between screens without loading a new page (history.replaceState): keep up.
            @Override
            public void doUpdateVisitedHistory(WebView v, String url, boolean isReload) {
                if (v == web && !loadFailed && !notice) lastPage = PageRecovery.reopen(url, HOME, HOST, null);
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

    /** A failed document must not end up in Back history. The website can restore this TV's
     *  room from local storage when a fresh WebView opens (see public/room-session.js).
     */
    private void openFreshView() {
        loadFailed = false;
        web = buildWebView();
        setContentView(web);
        web.requestFocus();
        hideSystemBars();
    }

    private void closeView() {
        recovery.cancelBack();
        WebView dead = web;
        web = null;
        if (dead != null && dead.getParent() instanceof ViewGroup) {
            ((ViewGroup) dead.getParent()).removeView(dead);
        }
        if (dead != null) dead.destroy();
    }

    private void replacePage(boolean reopen) {
        closeView();
        // At the crash limit, don't start another renderer just to display the notice.
        if (reopen) openFreshView();
        if (reopen) web.loadUrl(PageRecovery.reopen(lastPage, HOME, HOST, "engine"));
        else showNotice(STOPPED);
    }

    /** Local Android controls work even when the page cannot render. Back exits, OK retries. */
    @SuppressWarnings("deprecation") // The single-argument Html.fromHtml supports Fire OS 5.
    private void showNotice(String html) {
        endLaunchScreen();
        if (notice || isFinishing()) return;
        notice = true;
        if (web != null) closeView();
        setContentView(R.layout.recovery);
        TextView message = findViewById(R.id.recovery_message);
        message.setText(Html.fromHtml(html));
        Button retry = findViewById(R.id.recovery_retry);
        retry.setOnClickListener(v -> retryPage());
        retry.requestFocus();
    }

    private void retryPage() {
        if (!notice || isFinishing()) return;
        openFreshView();
        notice = false;
        recovery.reset();
        web.loadUrl(PageRecovery.reopen(lastPage, HOME, HOST, "retry"));
    }

    private void hideSystemBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
        else recovery.cancelBack();
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        // The focused button normally handles OK. Keep a fallback if a remote loses focus.
        if (notice && (keyCode == KeyEvent.KEYCODE_DPAD_CENTER || keyCode == KeyEvent.KEYCODE_ENTER)) {
            if (event.getRepeatCount() == 0) retryPage();
            return true;
        }
        // The remote's menu button takes you back to the Jambaloop home screen.
        if (keyCode == KeyEvent.KEYCODE_MENU) {
            if (event.getRepeatCount() != 0) return true;
            recovery.cancelBack();
            if (notice) {
                openFreshView();
                notice = false;
            }
            web.loadUrl(HOME);
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public void onBackPressed() {
        final int request = recovery.beginBack();
        if (notice || !PageRecovery.onSite(web.getUrl(), HOST)) {
            nativeBack();
            return;
        }
        final WebView page = web;
        // Web dialogs get the same cancellable close request as Escape in a browser. Closing a guide
        // also runs the website's close listener, which stops its soundtrack. No native JS bridge is exposed.
        final Runnable fallback = () -> {
            if (page != web || isFinishing() || !recovery.finishBack(request)) return;
            nativeBack();
        };
        // A stalled renderer must never trap the remote's Back button.
        page.postDelayed(fallback, 750);
        try {
            page.evaluateJavascript(BACK_SCRIPT, handled -> {
                if (page != web || isFinishing() || !recovery.finishBack(request)) return;
                page.removeCallbacks(fallback);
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
        recovery.cancelBack();
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        hideSystemBars();
    }

    @Override
    protected void onDestroy() {
        launch.removeCallbacks(launchCheck);
        closeView();
        super.onDestroy();
    }
}
