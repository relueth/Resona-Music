package com.resona.music;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/**
 * Zero-dependency ContentProvider that securely exposes downloaded APK updates
 * from cacheDir/updates/ to Android's system PackageInstaller.
 */
public class ApkUpdateFileProvider extends ContentProvider {

    public static final String AUTHORITY = "com.resona.music.fileprovider";

    public static Uri getUriForUpdateFile(String fileName) {
        return new Uri.Builder()
            .scheme("content")
            .authority(AUTHORITY)
            .appendPath("updates")
            .appendPath(fileName)
            .build();
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    private File resolveUpdateFile(Uri uri) throws FileNotFoundException {
        Context ctx = getContext();
        if (ctx == null || uri == null) {
            throw new FileNotFoundException("Invalid context or URI");
        }
        String lastSegment = uri.getLastPathSegment();
        if (lastSegment == null || lastSegment.isEmpty() || !lastSegment.endsWith(".apk")) {
            throw new FileNotFoundException("Only .apk files are permitted");
        }
        if (lastSegment.contains("/") || lastSegment.contains("\\") || lastSegment.contains("..")) {
            throw new FileNotFoundException("Invalid file name");
        }

        File updatesDir = new File(ctx.getCacheDir(), "updates");
        File target = new File(updatesDir, lastSegment);
        try {
            String baseCanonical = updatesDir.getCanonicalPath();
            String targetCanonical = target.getCanonicalPath();
            if (!targetCanonical.startsWith(baseCanonical + File.separator)) {
                throw new FileNotFoundException("Path traversal blocked");
            }
        } catch (IOException e) {
            throw new FileNotFoundException("Failed to resolve canonical path");
        }

        if (!target.exists() || !target.isFile()) {
            throw new FileNotFoundException("APK file not found: " + lastSegment);
        }
        return target;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File file = resolveUpdateFile(uri);
        return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public String getType(Uri uri) {
        return "application/vnd.android.package-archive";
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        try {
            File file = resolveUpdateFile(uri);
            String[] cols = (projection != null && projection.length > 0)
                ? projection
                : new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};

            String[] validCols = new String[cols.length];
            Object[] values = new Object[cols.length];
            int i = 0;
            for (String col : cols) {
                if (OpenableColumns.DISPLAY_NAME.equals(col)) {
                    validCols[i] = OpenableColumns.DISPLAY_NAME;
                    values[i] = file.getName();
                    i++;
                } else if (OpenableColumns.SIZE.equals(col)) {
                    validCols[i] = OpenableColumns.SIZE;
                    values[i] = file.length();
                    i++;
                }
            }

            String[] trimmedCols = new String[i];
            Object[] trimmedVals = new Object[i];
            System.arraycopy(validCols, 0, trimmedCols, 0, i);
            System.arraycopy(values, 0, trimmedVals, 0, i);

            MatrixCursor cursor = new MatrixCursor(trimmedCols, 1);
            cursor.addRow(trimmedVals);
            return cursor;
        } catch (FileNotFoundException e) {
            return new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE}, 0);
        }
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException("Read-only provider");
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        throw new UnsupportedOperationException("Read-only provider");
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        throw new UnsupportedOperationException("Read-only provider");
    }
}
