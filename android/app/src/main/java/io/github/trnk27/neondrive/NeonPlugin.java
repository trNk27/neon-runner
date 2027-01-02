package io.github.trnk27.neondrive;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;

/** Saves wallpapers to the phone's photos. */
@CapacitorPlugin(name = "Neon")
public class NeonPlugin extends Plugin {

    @PluginMethod
    public void save(PluginCall call) {
        String name = call.getString("name"), data = call.getString("data");
        if (name == null || data == null) {
            call.reject("nothing to save");
            return;
        }
        ContentResolver cr = getContext().getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.Images.Media.DISPLAY_NAME, name);
        v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
        v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Neon Drive");
        v.put(MediaStore.Images.Media.IS_PENDING, 1);
        Uri uri = null;
        try {
            uri = cr.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (uri == null) throw new IOException("no place to save to");
            try (OutputStream out = cr.openOutputStream(uri)) {
                out.write(Base64.decode(data, Base64.DEFAULT));
            }
            v.clear();
            v.put(MediaStore.Images.Media.IS_PENDING, 0);
            cr.update(uri, v, null, null);
            call.resolve();
        } catch (Exception e) {
            if (uri != null) cr.delete(uri, null, null);
            call.reject("the photo could not be written", e);
        }
    }
}
