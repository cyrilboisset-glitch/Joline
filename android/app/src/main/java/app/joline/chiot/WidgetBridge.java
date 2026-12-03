package app.joline.chiot;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Reçoit de l'appli le résumé à afficher et rafraîchit les widgets. */
@CapacitorPlugin(name = "JolineWidget")
public class WidgetBridge extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String data = call.getString("data", "{}");
        Context ctx = getContext();
        ctx.getSharedPreferences(JolineWidget.PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(JolineWidget.KEY, data)
            .apply();
        JolineWidget.refreshAll(ctx);
        call.resolve();
    }
}
