# Gemini Transcriber - GitHub Pages デプロイ手順

## 事前準備

- GitHubアカウント（[github.com](https://github.com) で作成可能）
- Git（[git-scm.com](https://git-scm.com) からダウンロード）

---

## デプロイ手順

### 1. GitHubで新しいリポジトリを作成

1. [github.com/new](https://github.com/new) にアクセス
2. Repository name: `gemini-transcriber`
3. **Public** を選択
4. 「Create repository」をクリック

### 2. ローカルでGit初期化とプッシュ

```powershell
cd C:\Users\s-takahashi\.gemini\antigravity\scratch\gemini-transcriber

# Git初期化
git init
git add .
git commit -m "Initial commit - Gemini Transcriber"

# GitHubリポジトリを追加（ユーザー名を置き換え）
git remote add origin https://github.com/YOUR_USERNAME/gemini-transcriber.git
git branch -M main
git push -u origin main
```

> ⚠️ `YOUR_USERNAME` を自分のGitHubユーザー名に置き換えてください

### 3. GitHub Pagesを有効化

1. GitHubリポジトリページを開く
2. **Settings** タブ → 左メニュー **Pages**
3. Source: **Deploy from a branch**
4. Branch: **main** / **/ (root)**
5. **Save**

### 4. 完了！

数分後、以下のURLでアクセス可能：
```
https://YOUR_USERNAME.github.io/gemini-transcriber/
```

---

## iPhone での使い方

1. Safari で上記URLを開く
2. 共有ボタン → 「ホーム画面に追加」
3. アプリのように使える！

---

## セキュリティ注意

> ⚠️ **APIキーはGitHubにアップしないでください**
> 
> APIキーはブラウザのlocalStorageに保存され、コードには含まれません。
> ただし、GitHub Pagesは公開されるため、URLを知っている人は誰でもアクセスできます。
