package io.github.melvinidroid.sweetspot;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Affiche le site Sweet Spot en plein écran. Le contenu vient du site : chaque mise en ligne arrive
 * toute seule. Hors réseau, le service worker du site sert la dernière version vue.
 */
public class MainActivity extends Activity {
    private static final String SITE = BuildConfig.SITE;
    private FrameLayout root;
    private WebView web;
    private boolean offline;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.clay));
        // Barres système, encoche et clavier : la page reste dans la zone visible, sur les deux écrans
        root.setOnApplyWindowInsetsListener((v, in) -> {
            Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(root);
        openWeb(linkOf(getIntent()));
        checkShell();
    }

    private static boolean ours(Uri u) {
        Uri s = Uri.parse(SITE);
        return u != null && s.getScheme().equals(u.getScheme()) && s.getAuthority().equals(u.getAuthority())
                && u.getPath() != null && u.getPath().startsWith(s.getPath());
    }

    private static String linkOf(Intent i) {
        return i != null && Intent.ACTION_VIEW.equals(i.getAction()) && ours(i.getData()) ? i.getDataString() : SITE;
    }

    private void openWeb(String url) {
        web = new WebView(this);
        // Transparent : le fond terre battue est derrière, et les marges de la fiche imprimée restent blanches
        web.setBackgroundColor(Color.TRANSPARENT);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "SweetSpotApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Dialogs());
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(url);
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (Intent.ACTION_VIEW.equals(i.getAction()) && ours(i.getData())) {
            // Même page, seul le #r= change : la page doit se recharger elle-même pour lire le lien
            String url = i.getDataString(), hash = i.getData().getEncodedFragment();
            web.evaluateJavascript("(function(){if(!document.getElementById('ver'))return false;location.hash=" + JSONObject.quote(hash == null ? "" : hash) + ";location.reload();return true})()",
                    ok -> { if (!"true".equals(ok)) web.loadUrl(url); });
        }
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        root.setBackgroundColor(getColor(R.color.clay));
    }

    @Override protected void onResume() { super.onResume(); web.onResume(); if (offline) web.loadUrl(SITE); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { root.removeAllViews(); web.destroy(); super.onDestroy(); }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("(function(){var a=document.getElementById('atelier');if(a&&!a.hidden){document.getElementById('at-close').click();return true}return false})()",
                r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    private void openOutside(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (ActivityNotFoundException ignored) { }
    }

    /** Une nouvelle version de l'appli Android elle-même (rare) : on propose le téléchargement. */
    private void checkShell() {
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(SITE + "android/version.json").openConnection();
                c.setConnectTimeout(8000); c.setReadTimeout(8000); c.setUseCaches(false);
                if (c.getResponseCode() != 200) return;
                ByteArrayOutputStream b = new ByteArrayOutputStream();
                try (InputStream in = c.getInputStream()) {
                    byte[] buf = new byte[4096];
                    for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n);
                }
                JSONObject o = new JSONObject(new String(b.toByteArray(), StandardCharsets.UTF_8));
                Uri apk = Uri.parse(o.getString("apk"));
                if (o.getInt("versionCode") <= BuildConfig.VERSION_CODE || !"https".equals(apk.getScheme())) return;
                String name = o.getString("versionName");
                runOnUiThread(() -> {
                    if (isFinishing() || isDestroyed()) return;
                    new AlertDialog.Builder(this).setTitle("Mise à jour de l'appli")
                            .setMessage("La version " + name + " de l'appli Android est disponible. Télécharge-la puis ouvre le fichier : tes réglages sont conservés.")
                            .setPositiveButton("Télécharger", (d, w) -> openOutside(apk))
                            .setNegativeButton("Plus tard", null).show();
                });
            } catch (Exception ignored) { /* hors réseau : on réessaiera au prochain lancement */ }
        }).start();
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (ours(r.getUrl())) return false;
            String s = r.getUrl().getScheme();
            if ("https".equals(s) || "http".equals(s)) openOutside(r.getUrl());
            return true;
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            if (!ours(Uri.parse(url))) return;
            // On regarde la page elle-même : onReceivedError se déclenche aussi quand le service worker
            // rate le réseau puis sert sa copie, alors que tout va bien
            v.evaluateJavascript("!!document.getElementById('ver')", ok -> {
                offline = !"true".equals(ok);
                if (offline) showOffline(v);
            });
        }

        private void showOffline(WebView v) {
            // Premier lancement sans réseau : rien n'est encore enregistré sur le téléphone
            v.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='margin:0;height:100vh;display:grid;place-content:center;justify-items:center;gap:16px;padding:24px;box-sizing:border-box;text-align:center;background:#b9502a;color:#fff;font:17px sans-serif'>"
                    + "<b style='font-size:24px'>Pas de connexion</b><span>Sweet Spot a besoin du réseau pour la première ouverture. Ensuite, il marche aussi hors ligne.</span>"
                    + "<a href='" + SITE + "' style='background:#fff;color:#1c1310;padding:14px 24px;border-radius:99px;text-decoration:none;font-weight:bold'>Réessayer</a>", "text/html", "utf-8", null);
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            // Android a repris la mémoire du moteur web : on repart sur une page neuve
            root.removeView(v); v.destroy(); openWeb(SITE);
            return true;
        }
    }

    /** Boîtes confirm() et prompt() de la page, sans l'adresse du site en titre. */
    private class Dialogs extends WebChromeClient {
        private AlertDialog.Builder box(String msg, JsResult r) {
            return new AlertDialog.Builder(MainActivity.this).setMessage(msg)
                    .setNegativeButton("Annuler", (d, w) -> r.cancel()).setOnCancelListener(d -> r.cancel());
        }

        @Override
        public boolean onJsConfirm(WebView v, String u, String msg, JsResult r) {
            box(msg, r).setPositiveButton("OK", (d, w) -> r.confirm()).show();
            return true;
        }

        @Override
        public boolean onJsPrompt(WebView v, String u, String msg, String def, JsPromptResult r) {
            EditText t = new EditText(MainActivity.this);
            t.setSingleLine(); t.setText(def); t.selectAll();
            FrameLayout f = new FrameLayout(MainActivity.this);
            int p = (int) (20 * getResources().getDisplayMetrics().density);
            f.setPadding(p, 0, p, 0); f.addView(t);
            box(msg, r).setView(f).setPositiveButton("OK", (d, w) -> r.confirm(t.getText().toString())).show();
            return true;
        }
    }

    /** Ce que la page ne peut pas faire seule dans une appli. */
    private class Bridge {
        @JavascriptInterface
        public void print() {
            runOnUiThread(() -> getSystemService(PrintManager.class).print("Sweet Spot - fiche de pose",
                    web.createPrintDocumentAdapter("Sweet Spot - fiche de pose"),
                    new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build()));
        }

        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Sweet Spot", text)));
        }

        @JavascriptInterface
        public void keepAwake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
    }
}
