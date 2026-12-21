package pl.trener.tokarka4110;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import android.os.Bundle;
import android.webkit.*;
import android.view.View;
import android.util.Log;
public class Main extends Activity {
    private WebView panel;
    private static final int READ=41, WRITE=42, LIMIT=1024*1024;
    private byte[] pending;
    private boolean choosing;
    // Do dokumentu trafia wyłącznie base64. Treść pliku pozostaje danymi.
    private void reply(String code, String message) {
        choosing=false;
        pending=null;
        panel.evaluateJavascript("Files.reply("+JSONObject.quote(code)+","+JSONObject.quote(message)+")",null);
    }
    public final class Documents {
        @JavascriptInterface public void choose(String action, String name, String raw) {
            runOnUiThread(() -> {
                if(choosing) return;
                boolean read="read".equals(action);
                if(!read && !("program".equals(action) || "backup".equals(action))) return;
                choosing=true;
                try {
                    Intent intent=new Intent(read?Intent.ACTION_OPEN_DOCUMENT:Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.putExtra(Intent.EXTRA_LOCAL_ONLY,true);
                    intent.setType(read?"*/*":"application/json");
                    if(!read) {
                        pending=raw.getBytes(StandardCharsets.UTF_8);
                        if(pending.length>LIMIT) throw new IOException();
                        intent.putExtra(Intent.EXTRA_TITLE,name);
                    }
                    startActivityForResult(intent,read?READ:WRITE);
                } catch(Exception e) {
                    reply("error","Nie można otworzyć wyboru pliku.");
                }
            });
        }
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request,result,data);
        if(request!=READ && request!=WRITE) return;
        if(result!=RESULT_OK || data==null || data.getData()==null) {
            reply("cancel","");
            return;
        }
        Uri uri=data.getData();
        if(!"content".equals(uri.getScheme())) {
            reply("error","Wybierz dokument w oknie systemowym.");
            return;
        }
        new Thread(() -> {
            try {
                if(request==READ) {
                    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                    try(InputStream in=getContentResolver().openInputStream(uri)) {
                        byte[] chunk=new byte[8192];
                        int n;
                        while((n=in.read(chunk))!=-1) {
                            if(bytes.size()+n>LIMIT) {
                                runOnUiThread(()->reply("error","Plik przekracza 1 MiB."));
                                return;
                            }
                            bytes.write(chunk,0,n);
                        }
                    }
                    String encoded=Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP);
                    runOnUiThread(()->reply("read",encoded));
                } else {
                    if(pending==null) throw new IOException();
                    try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")) {
                        out.write(pending);
                    }
                    runOnUiThread(()->reply("saved",""));
                }
            } catch(Exception e) {
                runOnUiThread(()->reply("error","Nie udało się odczytać lub zapisać dokumentu."));
            }
        }).start();
    }

    private void fullscreen(){
        getWindow().getDecorView().setSystemUiVisibility(5894);
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        fullscreen();
        panel=new WebView(this);
        setContentView(panel);
        WebSettings s=panel.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);
        s.setBlockNetworkLoads(true);
        panel.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
        });
        panel.setWebChromeClient(new WebChromeClient(){
            public boolean onConsoleMessage(ConsoleMessage m){
                if(m.messageLevel()==ConsoleMessage.MessageLevel.ERROR || getPackageName().endsWith(".test"))
                    Log.i("TrenerTest",m.sourceId()+" "+m.lineNumber()+" "+m.message());
                return true;
            }
        });
        panel.addJavascriptInterface(new Documents(),"TrenerDocuments");
        panel.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onWindowFocusChanged(boolean f){super.onWindowFocusChanged(f);if(f)fullscreen();}
    @Override public void onBackPressed(){panel.evaluateJavascript("$('files').open?$('files').close():act(lesson?'exitLesson':'back')",null);}
}
