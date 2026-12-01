package com.shakyacosmetic.pos;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private static final int FILE_CHOOSER_RESULT_CODE = 1001;
    private static final int PERMISSION_REQUEST_CODE = 1002;
    private File otaWwwDir;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.CAMERA}, PERMISSION_REQUEST_CODE);
            }
        }

        otaWwwDir = new File(getFilesDir(), "ota_www");
        if (!otaWwwDir.exists()) {
            otaWwwDir.mkdirs();
        }

        webView = new WebView(this);
        setContentView(webView);

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setAllowFileAccess(true);
        ws.setAllowContentAccess(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setCacheMode(WebSettings.LOAD_DEFAULT);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        webView.addJavascriptInterface(new AndroidPosBridge(this, webView, otaWwwDir), "ShakyaAndroidAPK");

        final WebViewAssetLoader.PathHandler otaHandler =
                new WebViewAssetLoader.InternalStoragePathHandler(this, otaWwwDir);
        final WebViewAssetLoader.PathHandler bundledHandler =
                new WebViewAssetLoader.AssetsPathHandler(this);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .setDomain("appassets.androidplatform.net")
                .addPathHandler("/assets/", path -> {
                    if (path != null && path.startsWith("www/")) {
                        String sub = path.substring(4);
                        File otaFile = new File(otaWwwDir, sub);
                        if (otaFile.isFile() && otaFile.length() > 0) {
                            WebResourceResponse r = otaHandler.handle(sub);
                            if (r != null && r.getData() != null) {
                                return r;
                            }
                        }
                    }
                    return bundledHandler.handle(path);
                })
                .build();

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith("https://appassets.androidplatform.net/") ||
                    url.startsWith("file:///android_asset/")) {
                    return false;
                }
                if (url.startsWith("rawbt:") || url.startsWith("upi:") ||
                    url.startsWith("whatsapp:") || url.startsWith("tel:") ||
                    url.startsWith("mailto:") || url.contains("wa.me/")) {
                    try {
                        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                        startActivity(intent);
                    } catch (Exception e) {}
                    return true;
                }
                return false;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> request.grant(request.getResources()));
            }

            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCb,
                                             FileChooserParams fileChooserParams) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = filePathCb;
                try {
                    Intent intent = fileChooserParams.createIntent();
                    startActivityForResult(intent, FILE_CHOOSER_RESULT_CODE);
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }

            @Override
            public boolean onConsoleMessage(ConsoleMessage cm) {
                return true;
            }
        });

        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
    }

    public static class AndroidPosBridge {
        private final Activity activity;
        private final WebView webView;
        private final File otaDir;

        AndroidPosBridge(Activity act, WebView wv, File dir) {
            this.activity = act;
            this.webView = wv;
            this.otaDir = dir;
        }

        @JavascriptInterface
        public void printPage() {
            activity.runOnUiThread(() -> {
                PrintManager pm = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
                if (pm != null) {
                    PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter("Shakya_POS_Receipt");
                    pm.print("Shakya POS Print", adapter, new PrintAttributes.Builder().build());
                }
            });
        }

        @JavascriptInterface
        public void performOtaUpdate(final String rawBaseUrl) {
            new Thread(() -> {
                int updatedCount = 0;
                try {
                    byte[] manBytes = downloadBytes(rawBaseUrl + "/ota_manifest.json");
                    JSONArray filesArr;
                    if (manBytes != null) {
                        JSONObject obj = new JSONObject(new String(manBytes, StandardCharsets.UTF_8));
                        filesArr = obj.optJSONArray("files");
                    } else {
                        filesArr = new JSONArray();
                        filesArr.put("index.html");
                        filesArr.put("sw.js");
                    }
                    if (filesArr != null) {
                        for (int i = 0; i < filesArr.length(); i++) {
                            String relPath = filesArr.optString(i, "");
                            if (relPath.isEmpty() || relPath.contains("..")) continue;
                            byte[] fileData = downloadBytes(rawBaseUrl + "/" + relPath);
                            if (fileData != null && fileData.length > 0) {
                                File target = new File(otaDir, relPath);
                                File parent = target.getParentFile();
                                if (parent != null && !parent.exists()) parent.mkdirs();
                                try (FileOutputStream fos = new FileOutputStream(target)) {
                                    fos.write(fileData);
                                }
                                updatedCount++;
                            }
                        }
                    }
                    final int finalCount = updatedCount;
                    activity.runOnUiThread(() -> {
                        Toast.makeText(activity, "OTA Updated " + finalCount + " files! Reloading...", Toast.LENGTH_SHORT).show();
                        webView.clearCache(true);
                        webView.reload();
                    });
                } catch (Exception e) {
                    final String err = e.getMessage();
                    activity.runOnUiThread(() ->
                        Toast.makeText(activity, "OTA Error: " + err, Toast.LENGTH_LONG).show()
                    );
                }
            }).start();
        }

        @JavascriptInterface
        public void clearOtaOverride() {
            deleteRecursive(otaDir);
            otaDir.mkdirs();
            activity.runOnUiThread(() -> {
                Toast.makeText(activity, "Reset to bundled APK version", Toast.LENGTH_SHORT).show();
                webView.clearCache(true);
                webView.reload();
            });
        }

        private static void deleteRecursive(File f) {
            if (f == null || !f.exists()) return;
            if (f.isDirectory()) {
                File[] children = f.listFiles();
                if (children != null) {
                    for (File c : children) deleteRecursive(c);
                }
            }
            f.delete();
        }

        private static byte[] downloadBytes(String urlStr) {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(urlStr + "?t=" + System.currentTimeMillis());
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(20000);
                conn.setRequestProperty("Cache-Control", "no-cache");
                if (conn.getResponseCode() != 200) return null;
                try (InputStream is = conn.getInputStream();
                     ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = is.read(buf)) != -1) {
                        bos.write(buf, 0, n);
                    }
                    return bos.toByteArray();
                }
            } catch (Exception e) {
                return null;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_RESULT_CODE) {
            if (filePathCallback == null) return;
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        } else {
            super.onActivityResult(requestCode, resultCode, data);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript(
                "(function(){ " +
                "const modals = ['designVariantsModal','editStockModal','bulkStockModal','scannerModal','upiQrModal','billModal','mandiInvoiceModal','shPosterModal','shAuditModal','shComboModal']; " +
                "for(let id of modals){ let m=document.getElementById(id); if(m && m.style.display && m.style.display!=='none'){ m.style.display='none'; return 'CLOSED_MODAL'; } } " +
                "return 'NONE'; })()",
                res -> {
                    if (res == null || !res.contains("CLOSED_MODAL")) {
                        if (webView.canGoBack()) webView.goBack();
                    }
                }
            );
        } else {
            super.onBackPressed();
        }
    }
}
