package com.ostavcorp.ostavdesk;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

public final class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String APP_HOME = "https://" + APP_HOST + "/index.html";
    private static final int PICK_PHOTOS = 1;

    private WebView web;
    private ValueCallback<Uri[]> photoResult;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(17, 27, 47));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets edges = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(edges.left, edges.top, edges.right, edges.bottom);
                return insets;
            });
        } else {
            getWindow().setStatusBarColor(Color.rgb(17, 27, 47));
            getWindow().setNavigationBarColor(Color.rgb(17, 27, 47));
        }
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (isApp(url)) return false;
                if (!request.isForMainFrame()) return true;
                String scheme = url.getScheme();
                if ("tel".equals(scheme)) openExternal(new Intent(Intent.ACTION_DIAL, url));
                if ("mailto".equals(scheme)) openExternal(new Intent(Intent.ACTION_SENDTO, url));
                if ("https".equals(scheme) && "www.google.com".equals(url.getHost()) && "/maps/search/".equals(url.getPath())) {
                    openExternal(new Intent(Intent.ACTION_VIEW, url));
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (photoResult != null) photoResult.onReceiveValue(null);
                photoResult = callback;
                try {
                    startActivityForResult(params.createIntent(), PICK_PHOTOS);
                } catch (ActivityNotFoundException error) {
                    photoResult = null;
                    callback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this, "Brak aplikacji do wyboru zdjęć.", Toast.LENGTH_SHORT).show();
                }
                return true;
            }
        });
        web.addJavascriptInterface(new PrintBridge(), "OstavAndroid");
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        web.loadDataWithBaseURL(APP_HOME, EmbeddedPage.html(), "text/html", null, APP_HOME);
    }

    /** Lets the embedded page print a protocol or save it as PDF through Android's print dialog. */
    public final class PrintBridge {
        @JavascriptInterface public void print(final String title) {
            runOnUiThread(() -> {
                PrintManager manager = (PrintManager) getSystemService(PRINT_SERVICE);
                String name = title == null || title.isEmpty() ? "OstavDesk" : title;
                manager.print(name, web.createPrintDocumentAdapter(name), new PrintAttributes.Builder().build());
            });
        }
    }

    private static boolean isApp(Uri url) {
        return "https".equals(url.getScheme()) && APP_HOST.equals(url.getHost())
            && (url.getPort() == -1 || url.getPort() == 443) && "/index.html".equals(url.getPath());
    }

    private void openExternal(Intent intent) {
        try { startActivity(intent); }
        catch (ActivityNotFoundException error) {
            Toast.makeText(this, "Brak aplikacji do otwarcia odnośnika.", Toast.LENGTH_SHORT).show();
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == PICK_PHOTOS && photoResult != null) {
            photoResult.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            photoResult = null;
        }
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
