package com.ostavcorp.ostavdesk;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
import java.util.ArrayList;
import java.util.Arrays;
import android.content.ClipData;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.os.Environment;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;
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
    private static final int CAMERA_REQUEST = 2;
    private PermissionRequest pendingCamera;

    private static final String RELEASES = "https://api.github.com/repos/Ostavcorp/ostavdesk/releases/latest";
    private static final String APK_URL = "https://github.com/Ostavcorp/ostavdesk/releases/latest/download/OstavDesk.apk";
    private boolean updateOffered;

    private WebView web;
    private ValueCallback<Uri[]> photoResult;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(2, 11, 22));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets edges = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(edges.left, edges.top, edges.right, edges.bottom);
                return insets;
            });
        } else {
            getWindow().setStatusBarColor(Color.rgb(2, 11, 22));
            getWindow().setNavigationBarColor(Color.rgb(2, 11, 22));
        }
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (isApp(url)) return false;
                if (!request.isForMainFrame()) return true;
                String scheme = url.getScheme();
                if ("tel".equals(scheme)) openExternal(new Intent(Intent.ACTION_DIAL, url));
                if ("mailto".equals(scheme)) openExternal(new Intent(Intent.ACTION_SENDTO, url));
                // Links to the website, downloads and maps open in the phone's browser or maps app.
                if ("https".equals(scheme)) openExternal(new Intent(Intent.ACTION_VIEW, url));
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            /** Camera for the QR scanner: only for the app's own page, after Android's runtime permission. */
            @Override public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean camera = Arrays.asList(request.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE);
                    if (!camera || !APP_HOST.equals(request.getOrigin().getHost())) { request.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE });
                    } else {
                        if (pendingCamera != null) pendingCamera.deny();
                        pendingCamera = request;
                        requestPermissions(new String[] { Manifest.permission.CAMERA }, CAMERA_REQUEST);
                    }
                });
            }

            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (photoResult != null) photoResult.onReceiveValue(null);
                photoResult = callback;
                try {
                    Intent pick = params.createIntent();
                    if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    startActivityForResult(pick, PICK_PHOTOS);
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
        checkForUpdate();
    }

    /** Compares the newest GitHub release (tag ending in -BUILD) with this app's versionCode. */
    private void checkForUpdate() {
        new Thread(() -> {
            try {
                HttpURLConnection http = (HttpURLConnection) new URL(RELEASES).openConnection();
                http.setConnectTimeout(8000);
                http.setReadTimeout(8000);
                http.setRequestProperty("Accept", "application/vnd.github+json");
                if (http.getResponseCode() != 200) return;
                InputStream in = http.getInputStream();
                ByteArrayOutputStream body = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                for (int n; (n = in.read(buffer)) > 0; ) body.write(buffer, 0, n);
                in.close();
                String tag = new JSONObject(body.toString("UTF-8")).optString("tag_name", "");
                int dash = tag.lastIndexOf('-');
                if (dash < 0) return;
                final long latest = Long.parseLong(tag.substring(dash + 1));
                PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
                long current = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
                if (latest > current) runOnUiThread(() -> offerUpdate(tag));
            } catch (Exception ignored) {
                // Offline or rate-limited: the app keeps working; the check runs again on next start.
            }
        }).start();
    }

    private void offerUpdate(String tag) {
        if (updateOffered || isFinishing()) return;
        updateOffered = true;
        new AlertDialog.Builder(this)
            .setTitle("Nowa wersja OstavDesk")
            .setMessage("Dostępna jest aktualizacja (" + tag + "). Pobrać i zainstalować teraz?")
            .setPositiveButton("Aktualizuj", (dialog, which) -> downloadUpdate())
            .setNegativeButton("Później", null)
            .show();
    }

    private void downloadUpdate() {
        try {
            final DownloadManager downloads = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(APK_URL))
                .setTitle("OstavDesk — aktualizacja")
                .setMimeType("application/vnd.android.package-archive")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, "OstavDesk-update-" + System.currentTimeMillis() + ".apk");
            final long id = downloads.enqueue(request);
            Toast.makeText(this, "Pobieranie aktualizacji…", Toast.LENGTH_SHORT).show();
            BroadcastReceiver done = new BroadcastReceiver() {
                @Override public void onReceive(Context context, Intent intent) {
                    if (intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1) != id) return;
                    try { unregisterReceiver(this); } catch (Exception ignored) { }
                    Uri apk = downloads.getUriForDownloadedFile(id);
                    if (apk == null) { openExternal(new Intent(Intent.ACTION_VIEW, Uri.parse(APK_URL))); return; }
                    Intent install = new Intent(Intent.ACTION_VIEW)
                        .setDataAndType(apk, "application/vnd.android.package-archive")
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    openExternal(install);
                }
            };
            IntentFilter filter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(done, filter, Context.RECEIVER_EXPORTED);
            else registerReceiver(done, filter);
        } catch (Exception error) {
            openExternal(new Intent(Intent.ACTION_VIEW, Uri.parse(APK_URL)));
        }
    }

    /** Lets the embedded page print a protocol or save it as PDF through Android's print dialog. */
    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != CAMERA_REQUEST || pendingCamera == null) return;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) pendingCamera.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE });
        else pendingCamera.deny();
        pendingCamera = null;
    }

    public final class PrintBridge {
        @JavascriptInterface public String version() {
            try {
                PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
                long code = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
                return info.versionName + " · build " + code;
            } catch (Exception error) {
                return "";
            }
        }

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
            photoResult.onReceiveValue(resultCode == RESULT_OK ? chosenFiles(data) : null);
            photoResult = null;
        }
    }

    /** Many galleries return the chosen photos in ClipData, which FileChooserParams.parseResult ignores. */
    private static Uri[] chosenFiles(Intent data) {
        if (data == null) return null;
        ClipData clip = data.getClipData();
        if (clip != null && clip.getItemCount() > 0) {
            ArrayList<Uri> list = new ArrayList<>();
            for (int i = 0; i < clip.getItemCount(); i++) {
                Uri uri = clip.getItemAt(i).getUri();
                if (uri != null) list.add(uri);
            }
            if (!list.isEmpty()) return list.toArray(new Uri[0]);
        }
        return data.getData() == null ? null : new Uri[] { data.getData() };
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
