package jp.ppcb.game;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.*;
import java.util.*;

public final class MainActivity extends Activity {
    private static final String ROOT = "https://appassets.androidplatform.net/";
    private WebView game;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setFitsSystemWindows(true);
        game = new WebView(this);
        frame.addView(game);
        setContentView(frame);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return !req.getUrl().toString().startsWith(ROOT);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String path = req.getUrl().getPath();
                if (req.getUrl().toString().startsWith(ROOT) && path != null && !path.contains("..")) {
                    try {
                        return asset(path.substring(1), req.getRequestHeaders());
                    } catch (IOException | NumberFormatException ignored) {}
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
            }
        });
        game.loadUrl(ROOT + "index.html");
    }

    private WebResourceResponse asset(String path, Map<String,String> headers) throws IOException {
        String ext = path.substring(path.lastIndexOf('.') + 1);
        String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        switch (ext) {
            case "js": mime = "text/javascript"; break;
            case "json": mime = "application/json"; break;
            case "svg": mime = "image/svg+xml"; break;
            case "ttf": mime = "font/ttf"; break;
            case "webmanifest": mime = "application/manifest+json"; break;
        }
        InputStream stream = getAssets().open(path);
        if (!ext.equals("mp3") && !ext.equals("mp4")) {
            return new WebResourceResponse(mime, mime != null && mime.startsWith("text/") ? "UTF-8" : null, stream);
        }
        // Support byte ranges for seeking in the two bundled media files.
        try (InputStream input = stream; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[16384];
            int n;
            while ((n = input.read(buffer)) > 0) out.write(buffer, 0, n);
            byte[] bytes = out.toByteArray();
            int start = 0, end = bytes.length - 1;
            Map<String,String> response = new HashMap<>();
            response.put("Accept-Ranges", "bytes");
            String range = null;
            for (String key : headers.keySet()) if ("Range".equalsIgnoreCase(key)) range = headers.get(key);
            boolean partial = range != null && range.matches("bytes=[0-9]+-[0-9]*");
            if (partial) {
                int dash = range.indexOf('-');
                start = Integer.parseInt(range.substring(6, dash));
                if (dash + 1 < range.length()) end = Math.min(end, Integer.parseInt(range.substring(dash + 1)));
                if (start > end) {
                    response.put("Content-Range", "bytes */" + bytes.length);
                    return new WebResourceResponse(mime, null, 416, "Range Not Satisfiable", response, null);
                }
                response.put("Content-Range", "bytes " + start + "-" + end + "/" + bytes.length);
            }
            int length = end - start + 1;
            response.put("Content-Length", Integer.toString(length));
            return new WebResourceResponse(mime, null, partial ? 206 : 200, partial ? "Partial Content" : "OK",
                response, new ByteArrayInputStream(bytes, start, length));
        }
    }

    @Override protected void onPause() {
        game.onPause();
        game.pauseTimers();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        game.resumeTimers();
        game.onResume();
    }
    @Override protected void onDestroy() {
        game.destroy();
        super.onDestroy();
    }
}
