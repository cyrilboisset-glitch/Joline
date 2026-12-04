package app.joline.education;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Reçoit de l'appli le résumé du jour et rafraîchit les widgets. */
@CapacitorPlugin(name = "EducationWidget")
public class WidgetBridge extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String data = call.getString("data", "{}");
        Context ctx = getContext();
        ctx.getSharedPreferences(EducationWidget.PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(EducationWidget.KEY, data)
            .apply();
        EducationWidget.refreshAll(ctx);
        call.resolve();
    }
}
