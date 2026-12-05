package app.joline.chiot;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Modules maison qui transmettent les données aux widgets d'écran d'accueil
        registerPlugin(WidgetBridge.class);
        registerPlugin(EducationBridge.class);
        super.onCreate(savedInstanceState);
        openPage(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openPage(intent);
    }

    // Le widget Éducation ouvre directement la partie Éducation.
    private void openPage(Intent intent) {
        if (intent == null || !"education".equals(intent.getStringExtra("page")) || getBridge() == null) return;
        intent.removeExtra("page");
        final String url = getBridge().getLocalUrl() + "/education/index.html#jour";
        getBridge().getWebView().post(() -> getBridge().getWebView().loadUrl(url));
    }
}
