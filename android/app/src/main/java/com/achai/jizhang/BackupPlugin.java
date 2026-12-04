package com.achai.jizhang;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * 备份相关的原生能力：分享文件、保存到「下载」目录、读写剪贴板。
 *
 * 用纯 Java 实现，避免引入需要 Kotlin 编译的第三方插件（本机离线环境下
 * Kotlin 编译器依赖拉不下来），Web 侧通过 window.Capacitor.Plugins.Backup 调用。
 */
@CapacitorPlugin(name = "Backup")
public class BackupPlugin extends Plugin {

    private static final String MIME_JSON = "application/json";

    /** 把备份写成缓存文件，再拉起系统分享面板（可发微信 / 存到文件 App）。 */
    @PluginMethod
    public void shareFile(PluginCall call) {
        String data = call.getString("data");
        String name = call.getString("name", "backup.json");
        if (data == null) {
            call.reject("缺少备份内容");
            return;
        }
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            File dir = new File(getContext().getCacheDir(), "backups");
            if (!dir.exists() && !dir.mkdirs()) {
                call.reject("无法创建缓存目录");
                return;
            }
            File file = new File(dir, name);
            FileOutputStream out = new FileOutputStream(file);
            out.write(bytes);
            out.close();

            String authority = getContext().getPackageName() + ".fileprovider";
            Uri uri = FileProvider.getUriForFile(getContext(), authority, file);

            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(MIME_JSON);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.putExtra(Intent.EXTRA_SUBJECT, "金币记账本备份");
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(send, "分享备份文件");
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(chooser);

            JSObject ret = new JSObject();
            ret.put("uri", uri.toString());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("分享失败：" + e.getMessage());
        }
    }

    /** 把备份写到系统「下载」目录（Android 10+ 走 MediaStore，低版本走应用外部目录）。 */
    @PluginMethod
    public void saveFile(PluginCall call) {
        String data = call.getString("data");
        String name = call.getString("name", "backup.json");
        if (data == null) {
            call.reject("缺少备份内容");
            return;
        }
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                values.put(MediaStore.MediaColumns.MIME_TYPE, MIME_JSON);
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = getContext()
                        .getContentResolver()
                        .insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    call.reject("无法创建下载文件");
                    return;
                }
                OutputStream os = getContext().getContentResolver().openOutputStream(uri);
                os.write(bytes);
                os.close();

                JSObject ret = new JSObject();
                ret.put("path", "下载/" + name);
                call.resolve(ret);
                return;
            }

            File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (dir == null) dir = getContext().getFilesDir();
            if (!dir.exists() && !dir.mkdirs()) {
                call.reject("无法创建目录");
                return;
            }
            File file = new File(dir, name);
            FileOutputStream out = new FileOutputStream(file);
            out.write(bytes);
            out.close();

            JSObject ret = new JSObject();
            ret.put("path", file.getAbsolutePath());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("保存失败：" + e.getMessage());
        }
    }

    /** 写入系统剪贴板。 */
    @PluginMethod
    public void copy(PluginCall call) {
        String text = call.getString("text", "");
        ClipboardManager cm = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
        if (cm == null) {
            call.reject("剪贴板不可用");
            return;
        }
        cm.setPrimaryClip(ClipData.newPlainText("金币记账本备份", text));
        call.resolve();
    }

    /** 读取系统剪贴板。 */
    @PluginMethod
    public void read(PluginCall call) {
        ClipboardManager cm = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
        String text = "";
        if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip() != null) {
            ClipData clip = cm.getPrimaryClip();
            if (clip.getItemCount() > 0) {
                CharSequence cs = clip.getItemAt(0).coerceToText(getContext());
                if (cs != null) text = cs.toString();
            }
        }
        JSObject ret = new JSObject();
        ret.put("value", text);
        call.resolve(ret);
    }
}
