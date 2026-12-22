package im.payme.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setWebViewClient(new BridgeWebViewClient(getBridge()) {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    String url = request.getUrl().toString();
                    return handleUrl(view, url) || super.shouldOverrideUrlLoading(view, request);
                }

                @Override
                @SuppressWarnings("deprecation")
                public boolean shouldOverrideUrlLoading(WebView view, String url) {
                    return handleUrl(view, url) || super.shouldOverrideUrlLoading(view, url);
                }

                private boolean handleUrl(WebView view, String url) {
                    if (url == null) return false;

                    Uri uri = Uri.parse(url);
                    String scheme = uri.getScheme();
                    String host = uri.getHost();

                    // Let the WebView handle your own site and standard web pages
                    if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
                        if (host != null && (host.equalsIgnoreCase("payme.im")
                                || host.endsWith(".payme.im"))) {
                            return false;
                        }
                    }

                    if (url.startsWith("intent://")) {
                    try {
                         Intent intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
                         view.getContext().startActivity(intent);
                        return true;
                    } catch (Exception e) {
                         return false;
                        }
                    }

                    // For any other scheme or external host, try to open it with Android Intent
                    try {
                        Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                        view.getContext().startActivity(intent);
                        return true;
                    } catch (Exception e) {
                        return false;
                    }
                }
            });
        }
    }
}