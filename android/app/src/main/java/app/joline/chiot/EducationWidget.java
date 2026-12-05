package app.joline.chiot;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONObject;

/** Widget d'écran d'accueil : programme du jour, série, points et rang. */
public class EducationWidget extends AppWidgetProvider {

    static final String PREFS = "education_widget";
    static final String KEY = "data";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager manager, int[] ids) {
        for (int id : ids) updateOne(ctx, manager, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager manager, int id, Bundle options) {
        updateOne(ctx, manager, id);
    }

    static void refreshAll(Context ctx) {
        AppWidgetManager manager = AppWidgetManager.getInstance(ctx);
        int[] ids = manager.getAppWidgetIds(new ComponentName(ctx, EducationWidget.class));
        for (int id : ids) updateOne(ctx, manager, id);
    }

    private static String todayIso() {
        Calendar c = Calendar.getInstance();
        return String.format(java.util.Locale.ROOT, "%04d-%02d-%02d",
            c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    static void updateOne(Context ctx, AppWidgetManager manager, int id) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.edu_widget);
        JSONObject d;
        try {
            d = new JSONObject(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "{}"));
        } catch (Exception e) {
            d = new JSONObject();
        }
        // Les données d'un jour précédent : le programme d'aujourd'hui n'est pas encore calculé.
        boolean fresh = todayIso().equals(d.optString("date", ""));
        String name = d.optString("name", "Joline");
        int done = fresh ? d.optInt("done", 0) : 0;
        int total = fresh ? d.optInt("total", 0) : 0;

        v.setTextViewText(R.id.title, "🎓 " + name);
        String sub;
        if (!d.has("date")) sub = "Ouvrez l'appli pour commencer";
        else if (!fresh) sub = "Nouveau programme du jour 🌅";
        else {
            String mood = d.optString("mood", "");
            sub = (mood.isEmpty() ? "" : mood + " ") + d.optString("mode", "");
        }
        v.setTextViewText(R.id.sub, sub);
        v.setTextViewText(R.id.count, total > 0 ? done + "/" + total : "—");
        v.setProgressBar(R.id.bar, 100, total > 0 ? Math.round(100f * done / total) : 0, false);
        v.setTextViewText(R.id.streak, "🔥 " + d.optInt("streak", 0));
        v.setTextViewText(R.id.points, "🪙 " + d.optInt("points", 0));
        v.setTextViewText(R.id.rank, d.optString("rankIcon", "🐣") + " " + d.optString("rank", ""));

        String next;
        if (!d.has("date")) next = "Touchez pour ouvrir le programme 🎓";
        else if (!fresh) next = "Faites le bilan du jour, puis c'est parti 💚";
        else if (total > 0 && done >= total) next = "✅ Programme terminé ! Repos et câlins 🐾";
        else next = "Ensuite : " + d.optString("next", "");
        v.setTextViewText(R.id.next, next);

        Intent open = new Intent(ctx, MainActivity.class);
        open.putExtra("page", "education");
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 0, open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.root, pi);

        manager.updateAppWidget(id, v);
    }
}
