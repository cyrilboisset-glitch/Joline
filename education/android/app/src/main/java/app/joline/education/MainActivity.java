package app.joline.education;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Module maison qui transmet les données au widget d'écran d'accueil
        registerPlugin(WidgetBridge.class);
        super.onCreate(savedInstanceState);
    }
}
