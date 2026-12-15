package com.gaokao.studycompanion;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final int FILE_CHOOSER_REQUEST = 1001;
    private static final String STATE_FILENAME = "mobile_state.json";

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        webView = new WebView(this);
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");
        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view,
                                             ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                try {
                    startActivityForResult(
                            Intent.createChooser(intent, "选择学习状态 JSON 文件"),
                            FILE_CHOOSER_REQUEST);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        webView.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                results = new Uri[]{data.getData()};
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript(
                    "(function(){return window.__mobileHandleBack ? !!window.__mobileHandleBack() : false;})()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if (!"true".equals(value)) {
                                MainActivity.super.onBackPressed();
                            }
                        }
                    });
        } else {
            super.onBackPressed();
        }
    }

    private final class AndroidBridge {
        @JavascriptInterface
        public String loadState() {
            File file = new File(getFilesDir(), STATE_FILENAME);
            if (!file.isFile()) {
                return "";
            }
            try (FileInputStream fis = new FileInputStream(file)) {
                byte[] buf = readAllBytes(fis, 16 * 1024 * 1024);
                return new String(buf, StandardCharsets.UTF_8);
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public boolean saveState(String json) {
            if (json == null) {
                return false;
            }
            File target = new File(getFilesDir(), STATE_FILENAME);
            File tmp = new File(getFilesDir(), STATE_FILENAME + ".tmp");
            try {
                try (FileOutputStream fos = new FileOutputStream(tmp)) {
                    fos.write(json.getBytes(StandardCharsets.UTF_8));
                    fos.getFD().sync();
                }
                if (target.exists() && !target.delete()) {
                    // Fallback to direct rename if supported
                }
                return tmp.renameTo(target);
            } catch (Exception e) {
                return false;
            }
        }

        private final java.util.concurrent.atomic.AtomicInteger syncGen = new java.util.concurrent.atomic.AtomicInteger(0);

        @JavascriptInterface
        public void fetchLanSync(final String urlStr) {
            fetchLanSync(urlStr, "");
        }

        @JavascriptInterface
        public void fetchLanSync(final String urlStr, final String reqId) {
            final int myGen = syncGen.incrementAndGet();
            final String safeReqId = reqId != null ? reqId : "";
            new Thread(new Runnable() {
                @Override
                public void run() {
                    boolean ok = false;
                    String payload;
                    HttpURLConnection conn = null;
                    try {
                        if (urlStr == null || (!urlStr.startsWith("http://") && !urlStr.startsWith("https://"))) {
                            throw new IllegalArgumentException("无效的同步地址");
                        }
                        URL url = new URL(urlStr);
                        conn = (HttpURLConnection) url.openConnection();
                        conn.setRequestMethod("GET");
                        conn.setConnectTimeout(5000);
                        conn.setReadTimeout(12000);
                        conn.setUseCaches(false);
                        int code = conn.getResponseCode();
                        InputStream is = (code >= 200 && code < 400) ? conn.getInputStream() : conn.getErrorStream();
                        if (is == null) {
                            throw new RuntimeException("HTTP " + code);
                        }
                        byte[] raw = readAllBytes(is, 16 * 1024 * 1024);
                        String body = new String(raw, StandardCharsets.UTF_8);
                        if (code >= 200 && code < 300) {
                            ok = true;
                            payload = body;
                        } else {
                            payload = "HTTP " + code;
                        }
                    } catch (Exception e) {
                        payload = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
                    } finally {
                        if (conn != null) {
                            conn.disconnect();
                        }
                    }
                    if (myGen != syncGen.get()) {
                        return;
                    }
                    final boolean finalOk = ok;
                    final String jsCall = "window.__onAndroidLanSyncResult && window.__onAndroidLanSyncResult("
                            + finalOk + "," + JSONObject.quote(payload) + "," + JSONObject.quote(safeReqId) + ");";
                    webView.post(new Runnable() {
                        @Override
                        public void run() {
                            if (myGen != syncGen.get()) {
                                return;
                            }
                            webView.evaluateJavascript(jsCall, null);
                        }
                    });
                }
            }).start();
        }
    }

    private static byte[] readAllBytes(InputStream is, int maxBytes) throws Exception {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int total = 0;
        int n;
        while ((n = is.read(buf)) != -1) {
            total += n;
            if (total > maxBytes) {
                throw new IllegalStateException("数据超出大小限制");
            }
            bos.write(buf, 0, n);
        }
        return bos.toByteArray();
    }
}
