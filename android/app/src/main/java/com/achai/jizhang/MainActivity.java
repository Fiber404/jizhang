package com.achai.jizhang;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // 纯 Java 实现的原生备份插件（分享文件 / 保存文件 / 剪贴板）
        registerPlugin(BackupPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
