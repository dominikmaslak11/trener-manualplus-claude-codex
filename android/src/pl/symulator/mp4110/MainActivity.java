package pl.symulator.mp4110;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final int OTWORZ = 1, ZAPISZ = 2;
    private WebView web;
    private ValueCallback<Uri[]> wybor;
    private String doZapisu;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setTextZoom(100);
        web.setBackgroundColor(0xFF22282E);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public void exit() { runOnUiThread(MainActivity.this::finish); }
            @JavascriptInterface public void save(String name, String text) { runOnUiThread(() -> zapisz(name, text)); }
        }, "Android");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (wybor != null) wybor.onReceiveValue(null);
                wybor = cb;
                return start(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OTWORZ);
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    /** Systemowe okno wyboru miejsca (także pendrive); bez uprawnień do pamięci. */
    private void zapisz(String name, String text) {
        doZapisu = text;
        start(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), ZAPISZ);
    }

    private boolean start(Intent i, int kod) {
        try { startActivityForResult(i, kod); return true; }
        catch (ActivityNotFoundException e) { if (kod == ZAPISZ) zapisano(false); else wybor = null; return false; }
    }

    private void zapisano(boolean ok) { web.evaluateJavascript("IO.saved(" + ok + ")", null); }

    @Override protected void onActivityResult(int kod, int wynik, Intent d) {
        super.onActivityResult(kod, wynik, d);
        Uri u = wynik == RESULT_OK && d != null ? d.getData() : null;
        if (kod == OTWORZ && wybor != null) {
            wybor.onReceiveValue(u == null ? null : new Uri[]{u});
            wybor = null;
        } else if (kod == ZAPISZ && u != null && doZapisu != null) {
            try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) {
                o.write(doZapisu.getBytes(StandardCharsets.UTF_8));
                o.flush();
                zapisano(true);
            } catch (Exception e) { zapisano(false); }
        }
        if (kod == ZAPISZ) doZapisu = null;
    }

    @Override public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }

    /** Wstecz zamyka okno nauki albo działa jak softkey „Powrót”. */
    @Override public boolean onKeyDown(int k, KeyEvent e) {
        if (k != KeyEvent.KEYCODE_BACK) return super.onKeyDown(k, e);
        web.evaluateJavascript("(function(){if(UI.popOk)LEARN.press('ok');else if(document.querySelector('#over').style.display==='block')LEARN.close();else if(UI.big)bigView();else LEARN.press('s:back');})()", null);
        return true;
    }
}
