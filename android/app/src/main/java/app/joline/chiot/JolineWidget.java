package app.joline.chiot;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Shader;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Calendar;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget d'écran d'accueil : Joline, son âge et ses prochains rappels. */
public class JolineWidget extends AppWidgetProvider {

    static final String PREFS = "joline_widget";
    static final String KEY = "data";

    private static final int[] ROWS = { R.id.row1, R.id.row2, R.id.row3 };
    private static final int[] ICONS = { R.id.row1_icon, R.id.row2_icon, R.id.row3_icon };
    private static final int[] TITLES = { R.id.row1_title, R.id.row2_title, R.id.row3_title };
    private static final int[] BADGES = { R.id.row1_badge, R.id.row2_badge, R.id.row3_badge };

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
        int[] ids = manager.getAppWidgetIds(new ComponentName(ctx, JolineWidget.class));
        for (int id : ids) updateOne(ctx, manager, id);
    }

    static void updateOne(Context ctx, AppWidgetManager manager, int id) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_joline);
        JSONObject d;
        try {
            d = new JSONObject(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "{}"));
        } catch (Exception e) {
            d = new JSONObject();
        }
        long today = todayUtc();

        String name = d.optString("name", "Joline");
        v.setTextViewText(R.id.name, name);

        String birth = d.optString("birth", "");
        String sub = birth.isEmpty() ? "Ouvrez l'appli pour commencer" : ageLabel(parse(birth), today);
        String weight = d.optString("weight", "");
        if (!weight.isEmpty()) sub += " · " + weight;
        v.setTextViewText(R.id.age, sub);

        Bitmap photo = decodePhoto(d.optString("photo", ""));
        if (photo != null) v.setImageViewBitmap(R.id.avatar, photo);
        else v.setImageViewResource(R.id.avatar, R.drawable.widget_paw);

        int late = d.optInt("lateCount", 0);
        if (late > 0) {
            v.setViewVisibility(R.id.late_chip, View.VISIBLE);
            v.setTextViewText(R.id.late_chip, "⚠ " + late + " en retard");
        } else {
            v.setViewVisibility(R.id.late_chip, View.GONE);
        }

        JSONArray items = d.optJSONArray("items");
        int n = items == null ? 0 : Math.min(items.length(), ROWS.length);
        for (int i = 0; i < ROWS.length; i++) {
            if (i >= n) {
                v.setViewVisibility(ROWS[i], View.GONE);
                continue;
            }
            JSONObject it = items.optJSONObject(i);
            v.setViewVisibility(ROWS[i], View.VISIBLE);
            v.setTextViewText(ICONS[i], it.optString("icon", "🐾"));
            v.setTextViewText(TITLES[i], it.optString("title", ""));
            String due = it.optString("due", "");
            long days = due.isEmpty() ? 0 : Math.round((parse(due) - today) / 86400000.0);
            v.setTextViewText(BADGES[i], relLabel(days));
            v.setInt(BADGES[i], "setBackgroundResource",
                days < 0 ? R.drawable.widget_badge_late : days <= 1 ? R.drawable.widget_badge_soon : R.drawable.widget_badge);
        }
        v.setViewVisibility(R.id.empty, n == 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.empty, birth.isEmpty() ? "Touchez pour ouvrir Joline 🐾" : "Rien à prévoir pour l'instant 🎉");

        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 0, open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.root, pi);

        manager.updateAppWidget(id, v);
    }

    // --- Dates (minuit UTC, comme dans l'appli) -----------------------------

    private static long todayUtc() {
        Calendar local = Calendar.getInstance();
        Calendar c = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
        c.clear();
        c.set(local.get(Calendar.YEAR), local.get(Calendar.MONTH), local.get(Calendar.DAY_OF_MONTH));
        return c.getTimeInMillis();
    }

    private static long parse(String s) {
        String[] p = s.split("-");
        Calendar c = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
        c.clear();
        c.set(Integer.parseInt(p[0]), Integer.parseInt(p[1]) - 1, Integer.parseInt(p[2]));
        return c.getTimeInMillis();
    }

    private static String plural(long n, String one, String many) {
        return n + " " + (n > 1 ? many : one);
    }

    static String ageLabel(long birth, long today) {
        long days = Math.round((today - birth) / 86400000.0);
        if (days < 0) return "Bientôt là !";
        if (days < 112) {
            long w = days / 7, r = days % 7;
            return plural(w, "semaine", "semaines") + (r > 0 ? " et " + plural(r, "jour", "jours") : "");
        }
        Calendar c = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
        c.setTimeInMillis(birth);
        int months = 0;
        while (true) {
            Calendar next = (Calendar) c.clone();
            next.add(Calendar.MONTH, 1);
            if (next.getTimeInMillis() > today) break;
            c = next;
            months++;
        }
        if (months < 24) return months + " mois";
        int y = months / 12, m = months % 12;
        return y + " ans" + (m > 0 ? " et " + m + " mois" : "");
    }

    static String relLabel(long d) {
        if (d < 0) return "En retard";
        if (d == 0) return "Aujourd'hui";
        if (d == 1) return "Demain";
        if (d < 14) return "Dans " + d + " j";
        if (d < 60) return "Dans " + Math.round(d / 7.0) + " sem.";
        return "Dans " + Math.round(d / 30.4) + " mois";
    }

    // --- Photo ronde ------------------------------------------------------

    private static Bitmap decodePhoto(String dataUrl) {
        if (dataUrl == null || !dataUrl.startsWith("data:image")) return null;
        try {
            byte[] bytes = Base64.decode(dataUrl.substring(dataUrl.indexOf(',') + 1), Base64.DEFAULT);
            Bitmap src = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
            if (src == null) return null;
            int size = 160;
            Bitmap scaled = Bitmap.createScaledBitmap(src, size, size, true);
            Bitmap out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
            Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
            paint.setShader(new BitmapShader(scaled, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP));
            new Canvas(out).drawCircle(size / 2f, size / 2f, size / 2f, paint);
            return out;
        } catch (Exception e) {
            return null;
        }
    }
}
