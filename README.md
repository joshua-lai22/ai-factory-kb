# Hybrid AI Factory 知識庫

用 MkDocs Material 產生的靜態網站。內容都在 `docs/` 底下的 Markdown 檔，推到 GitHub 的 `main` 分支後會自動發佈到 GitHub Pages。

## 第一次發佈

1. 在 GitHub 建一個 **Public** 的空 repository，例如 `ai-factory-kb`。
2. 把這個資料夾的全部內容放進去，包含 `.github` 資料夾。
3. 到 repository 的 Actions 頁面，等「發佈網站」跑完，會出現綠色勾勾。
4. 到 Settings → Pages，Source 選「Deploy from a branch」，Branch 選 `gh-pages`、資料夾選 `/ (root)`，按 Save。
5. 一兩分鐘後網站就在 `https://joshua-lai22.github.io/ai-factory-kb/`。

## 之後更新

改 `docs/` 裡的 Markdown 檔並推到 `main`，網站會自動重新發佈。新增頁面時，記得在 `mkdocs.yml` 的 `nav` 加一行。

## 在自己的電腦預覽（選用）

```
pip install -r requirements.txt
mkdocs serve
```

然後開 http://127.0.0.1:8000
