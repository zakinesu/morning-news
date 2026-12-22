# N Picks

毎朝更新される朝刊ニュースサイトです。日本・ベトナム・東南アジア・世界のニュースを、要点3行と影響の解説つきで1本ずつ読めます。GitHub Pages で公開します。

## ファイル

| ファイル | 役割 |
| --- | --- |
| `index.html` | ページ本体。ビルドは不要で、このまま動く |
| `news.json` | その日の記事。毎朝入れ替わる |
| `thumbs.json` | 記事ごとのサムネイル（SVG）。毎朝入れ替わる |
| `scripts/make-public.mjs` | 解説つきの `news.json` から、公開用の `news.json` を作る |
| `scripts/validate.mjs` | 2つのデータが表示できる形か、公開しない解説が混ざっていないかを確かめる |
| `.github/workflows/pages.yml` | `main` の内容を確かめて GitHub Pages に公開する |
| `.github/workflows/publish-news.yml` | `claude/` ではじまるブランチに置かれたデータを `main` に取り込む |

## 毎朝の更新の流れ

1. Claude の定期タスクが、その日の `news.json` と `thumbs.json` を作り、`news.json` を `scripts/make-public.mjs` に通してから、このリポジトリに push する
2. `main` に直接 push された場合は、`pages.yml` がデータを確かめてから公開する
3. `claude/…` ブランチに push された場合は、`publish-news.yml` がデータを確かめ、2つのファイルだけを `main` に入れて、公開しなおす

データに問題があると公開は止まり、サイトは前の版のまま残ります。止まった理由は Actions のログに出ます。

## はじめに一度だけ行う設定

1. GitHub にリポジトリを作り、このフォルダの中身を `main` ブランチに push する
2. リポジトリの Settings → Pages → Build and deployment の Source を「GitHub Actions」にする
3. Actions タブで「サイトを公開する」が成功すると、`https://<ユーザー名>.github.io/<リポジトリ名>/` で見られる

## 手元で確かめる

```bash
node scripts/validate.mjs
```

```bash
python3 -m http.server 4173
```

`http://localhost:4173` を開きます。

## データの形

`news.json` は1行に1レコードの配列です。2行目がメタ行、3行目以降が記事です。

```json
[
{"meta":1,"updated":"YYYY-MM-DD HH:MM","edition":"5:00版","picks":["必読記事のurl"]},
{"r":"jp|vn|sea|world","d":"YYYY-MM-DD","lv":1,"t":"見出し","s":"要点の3文。","x":{"i":"影響"},"g":{"w":"用語","d":"説明"},"src":"媒体名","url":"記事のURL","tag":"分野"}
]
```

`thumbs.json` も同じ形で、2行目が `{"meta":1}`、以降が `{"u":"記事のurl","svg":"<svg …>…</svg>"}` です。サイトは、メタ行の `updated` と同じ日付の記事だけを表示します。

## 公開版に載せないもの

もとのデータには、記事ごとに `x.j`（仕事への関わり）と `x.a`（次の一手）がありますが、このリポジトリには入れません。リポジトリは公開なので、一度 push した内容は履歴に残ります。push の前に必ず変換します。

```bash
node scripts/make-public.mjs <もとの news.json> news.json
```

`scripts/validate.mjs` は、この2つが残っているデータを見つけると公開を止めます。ただし止まるのはサイトへの反映だけで、push した時点でリポジトリには入ってしまいます。

## 注意

- 要点・解説・サムネイルは Claude が作っています。事実関係は元記事で確認してください
- 検索エンジンには載らない設定（`noindex` と `robots.txt`）にしています。載せたい場合は、`index.html` の `robots` の行と `robots.txt` を外します
- 既読・保存・文字サイズは、見ているブラウザの中だけに残ります
- 動きは [Motion](https://motion.dev/)（版 15.0.3）を jsDelivr から読み込んで付けています。読み込めないときや、端末が「視差効果を減らす」設定のときは、動きなしでそのまま使えます
