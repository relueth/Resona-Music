# Resona (レソナ) - YouTube Music Player (Web & Android APK)

[![Build Android APK](https://github.com/relueth/Resona---Android-YouTube-Music-Player/actions/workflows/build-apk.yml/badge.svg)](https://github.com/relueth/Resona---Android-YouTube-Music-Player/actions/workflows/build-apk.yml)
![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20Android%2014+-blue.svg)
![Kotlin](https://img.shields.io/badge/Kotlin-2.0.21-purple.svg)
![Jetpack Compose](https://img.shields.io/badge/UI-Jetpack%20Compose%20%26%20Material%203-emerald.svg)

**Resona (レソナ)** は、洗練されたデザインと快適な音楽体験を提供するYouTube Musicプレイヤーです。
React + Vite によるモダンなウェブアプリケーションと、Kotlin + Jetpack Compose + AndroidX Media3 (ExoPlayer) による完全なネイティブAndroidアプリのハイブリッド構成になっています。

---

## 📱 Android APKの入手・ダウンロード方法

本リポジトリには、GitHub Actions による **APK自動ビルド・リリース機能** が組み込まれています。

### 方法1: GitHub Actions からダウンロード (推奨・最速)
1. 本リポジトリの **[Actions]** タブを開きます。
2. 一覧から最新の **「Build Android APK (Resona)」** ワークフローを選択します。
3. 画面下部の **「Artifacts (成果物)」** セクションにある **`Resona-Music-Android-v1.0.apk`** をクリックしてダウンロードします。
4. お手元の Android スマートフォンに転送し、インストールしてください。

### 方法2: Releases からダウンロード
- 本リポジトリの **[Releases]** ページから最新のデバッグAPKをワンクリックでダウンロードできます。

### 方法3: ローカルでビルドする場合 (Android Studio)
```bash
# リポジトリをクローン
git clone https://github.com/relueth/Resona---Android-YouTube-Music-Player.git
cd Resona---Android-YouTube-Music-Player/android

# gradlew に実行権限を付与
chmod +x gradlew

# Debug APKをビルド
./gradlew assembleDebug
```
ビルド完了後、`android/app/build/outputs/apk/debug/app-debug.apk` にAPKファイルが出力されます。

---

## 🚀 主な機能・特徴

### 🎵 音楽再生 ＆ バックグラウンド再生
- **完全なバックグラウンド＆画面ロック再生 (Android)**:
  - AndroidX Media3 (ExoPlayer) と `MediaSessionService` を採用
  - 画面消灯時や別アプリ使用中も音途切れのない高音質バックグラウンド再生
  - 有線イヤホン・Bluetoothヘッドホンの物理ボタン (再生/停止/曲送り) に完全対応
- **ウェブ版バックグラウンド再生アシスト (Web)**:
  - Picture-in-Picture (PiP) モード対応 (別タブや別アプリ作業中も浮動ミニプレイヤーで継続再生)
  - ロック画面 MediaSession API 完全同期
  - PWA (Progressive Web App) 対応 (ホーム画面追加でネイティブ同様の操作感)

### 🔁 リピート再生 (1曲リピート & 全曲ループ)
- **1曲リピート (`one`)**: 曲終了時に確実に0秒から自動で再開する高信頼リプレイエンジン
- **全曲リピート (`all`)**: キューの最後の曲が終了すると、先頭曲からシームレスにループ再生
- **インテリジェント・シャッフル (Human Shuffle)**:
  - Spotify / Apple Music と同様の人間的シャッフルアルゴリズム
  - 同一アーティストや同一ジャンルの不自然な偏りを自動排除

### 🔍 検索 ＆ 検索履歴ダイレクト再生
- **リアルタイム YouTube 検索**: 日本語・英語での即時サジェスト候補表示
- **検索履歴からダイレクト再生**:
  - 過去に検索した曲を一覧表示し、タップするだけで瞬時にダイレクト再生
  - 不要な履歴の個別削除や一括クリアにも対応

### 💖 フィーリング・レコメンド ＆ 学習エンジン
- 気分（Chill, Energy, Focus, Night Drive, Melancholy, Workout）に合わせたおすすめ曲提案
- ユーザーのスキップ・完聴行動を学習し、好みの曲の選曲率を最適化 (Android: Room Database / Web: LocalStorage)

### 🎨 Material 3 デザイン ＆ ホーム画面ウィジェット
- **ボトムナビゲーション**: 邪魔な文字ラベルを廃止し、スッキリとしたアイコンのみのモダンボトムバー
- **Android ホーム画面ウィジェット (Glance)**: ワンタップで気分に応じた音楽を即時再生

---

## 🛠 プロジェクト構成

```
.
├── .github/
│   └── workflows/
│       └── build-apk.yml           # GitHub Actions APK自動ビルド設定
├── android/                        # Android ネイティブアプリ (Kotlin)
│   ├── app/
│   │   ├── build.gradle.kts
│   │   ├── src/main/
│   │   │   ├── AndroidManifest.xml
│   │   │   ├── java/com/resona/music/
│   │   │   │   ├── MainActivity.kt                # Jetpack Compose UI
│   │   │   │   ├── ResonaApplication.kt
│   │   │   │   ├── data/                          # Room DB & モデル
│   │   │   │   ├── engine/HumanShuffleEngine.kt   # シャッフルエンジン
│   │   │   │   ├── service/ResonaMusicService.kt  # Media3 バックグラウンド再生
│   │   │   │   └── widget/ResonaWidget.kt         # ホーム画面ウィジェット
│   │   │   └── res/                               # リソース (アイコン・テーマ)
│   ├── gradle/
│   ├── build.gradle.kts
│   └── gradlew
├── src/                            # ウェブ版 (React 19 + TypeScript + Vite)
│   ├── components/                 # UIコンポーネント (YouTubeAudioPlayer等)
│   ├── utils/                      # バックグラウンド再生補助・MediaSession等
│   └── App.tsx                     # メインアプリケーション
├── server.ts                       # Express バックエンド (YouTube検索プロキシ)
├── package.json
└── README.md
```

---

## 📄 ライセンス
MIT License
