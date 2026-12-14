package ru.budunov.budget;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private static final int EXPORT = 10, IMPORT = 11;
    private static final String PAGE = "file:///android_asset/index.html";
    private SharedPreferences store;
    private WebView web;
    private String pending;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        store = getSharedPreferences("private_ledger", MODE_PRIVATE);
        web = new WebView(this);
        web.setBackgroundColor(0xfff4f6f8);
        getWindow().setStatusBarColor(0xff132c46);
        getWindow().setNavigationBarColor(0xff132c46);
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptEnabled(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, android.webkit.WebResourceRequest request) {
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "BudgetAndroid");
        setContentView(web);
        web.loadUrl(PAGE);
    }

    private final class Bridge {
        @JavascriptInterface public String read() { return store.getString("ledger",""); }
        @JavascriptInterface public boolean write(String value) {
            if (value == null || value.length() > 3000000) return false;
            return store.edit().putString("ledger",value).commit();
        }
        @JavascriptInterface public void minimize() {
            runOnUiThread(() -> moveTaskToBack(true));
        }
        @JavascriptInterface public void exportFile(String name, String content) {
            runOnUiThread(() -> {
                pending = content;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(name.endsWith(".json") ? "application/json" : "text/csv");
                i.putExtra(Intent.EXTRA_TITLE,name);
                choose(i, EXPORT);
            });
        }
        @JavascriptInterface public void openFile() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                choose(i, IMPORT);
            });
        }
    }

    private void choose(Intent intent, int request) {
        try {
            startActivityForResult(intent, request);
        } catch (RuntimeException e) {
            pending = null;
            script("window.fileResult(false)");
        }
    }
    private void script(String js) {
        if (web != null) web.evaluateJavascript(js,null);
    }
    @Override public void onBackPressed() {
        script("window.back()");
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request,result,data);
        String payload = pending;
        pending = null;
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        if (!"content".equals(uri.getScheme())) {
            script("window.fileResult(false)");
            return;
        }
        new Thread(() -> {
            try {
                if (request == EXPORT && payload != null) {
                    try (OutputStream out = getContentResolver().openOutputStream(uri,"wt")) {
                        if (out == null) throw new java.io.IOException();
                        out.write(payload.getBytes(StandardCharsets.UTF_8));
                    }
                    runOnUiThread(() -> script("window.fileResult(true)"));
                } else if (request == IMPORT) {
                    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                    try (InputStream in = getContentResolver().openInputStream(uri)) {
                        if (in == null) throw new java.io.IOException();
                        byte[] buffer = new byte[16384];
                        int n;
                        while ((n = in.read(buffer)) != -1) {
                            if (bytes.size() + n > 12 * 1024 * 1024) throw new java.io.IOException();
                            bytes.write(buffer,0,n);
                        }
                    }
                    String encoded = Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP);
                    runOnUiThread(() -> script("window.import64('" + encoded + "')"));
                } else {
                    runOnUiThread(() -> script("window.fileResult(false)"));
                }
            } catch (Exception e) {
                runOnUiThread(() -> script("window.fileResult(false)"));
            }
        }).start();
    }
    @Override protected void onDestroy() {
        web.removeJavascriptInterface("BudgetAndroid");
        web.destroy();
        web = null;
        super.onDestroy();
    }
}
