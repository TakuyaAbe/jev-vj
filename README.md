# Jev VJ

![Jev VJ 操作説明動画 0:20 — 仕組み: 音源 → DSP → 映像 / MAGI×3 → 合議 → 決定](docs/howto-0m20s.png)

音声解析（DSP）でビートを刻み、TypeSafe の System One モデル **Jev** が数小節ごとに
「今どのセクションか / 次のシーン / 激しさ / 色調 / ドロップは近いか」を判断する
VJ プロトタイプ。Jev はテキスト入力のみなので音は直接渡さない。
**フレーム単位の反応はコード、小節単位の"意味"判断は Jev** という分業。

```
mic / file / demo ──▶ AnalyserNode (50 Hz)
                        ├─ band levels, flux, onsets ──▶ renderer (every frame: beat pulse, bass, waveform)
                        ├─ beat tracker (bpm / bar)
                        └─ bar summaries (last 12 bars) ──▶ Jev every N bars ──▶ scene / intensity / palette
                                                                  └─ drop_scene (先読み) → armed → DSP がドロップ検知した瞬間に cut
```

## 実測

- Jev 往復 ≈ 0.25–0.6 s（state ≈ 3k tokens、8 questions 並列）。128 BPM の 1 小節は 1.9 s なので 1–2 小節ごとに余裕で聞ける。
- コスト ≈ $0.13 / 時間（2 小節ごと）。
- ビート追従は自己相関 + コムフィルタ。デモ曲（128 BPM）は 4 秒で 128.1 にロック。
- デモ曲の通し（2026-09-22 実測）: ブレイクダウンで Waves/Kaleido・intensity 0.15 → 2 回目のビルドで Jev が build / drop_soon 0.62 → Strobe を arm →
  9 秒後、DSP がキックの復帰を検知した瞬間に Strobe へ cut → 8 小節で Grid へ（コード側の上限）。38 コール / $0.005。

## デプロイ（Cloudflare Workers → https://jevj.sayuno.me）

`worker/index.ts` が静的ビルド（`dist/`, Workers Static Assets）を配信し、`/api/jev` を TypeSafe に中継する。ログインは無し（公開）。
API キーは Worker の secret にしかない。課金の走る `/api/jev` は 3 段で守る:

1. **同一オリジンからの POST だけ**通す（`Sec-Fetch-Site` / `Origin` はブラウザが付ける値で、ページの JS からは偽装できない）。
2. **質問 ID の許可リスト**（`phase`, `drop_soon`, `switch_now`, `scene`, `drop_scene`, `intensity`, `palette`, `transition`, `kime`, `kime_on_drop`, `fx`）以外は中継しない。他用途の LLM 代理には使えない。
3. **Rate Limiting バインディング**（`wrangler.jsonc` の `ratelimits`）: クライアント IP ごとに 90 回/分、サイト全体で 400 回/分。3 体合議は 1 審議 3 回なので通常運用は 20〜45 回/分。
   最悪ケース（全体上限に張り付き）でも 400 回/分 ≈ 2.2M tokens/分 ≈ $0.09/分。

さらに、ファイル名っぽいパス（`/tracks/x.mp3` など）が無いときは SPA の index.html を返さず 404 にし、`/assets/` は immutable、mp3 は 1 日、HTML は no-cache でキャッシュする。
`/api/spotify` は本番では `unavailable` を返す（AppleScript はローカル専用）。`public/.assetsignore` で `.omc` などのツール状態ファイルを公開物から除外。

```bash
npm run build                      # dist/ + worker の型チェック
npm run preview:worker             # wrangler dev（port 8788）。POST のテストは Origin: http://jevj.sayuno.me を付ける（dev は routes のホスト名で URL を組む）
npx wrangler secret put TYPESAFE_API_KEY
npm run deploy                     # wrangler deploy（routes: jevj.sayuno.me, custom_domain → DNS も自動）
```

- `wrangler.jsonc` の `routes` が custom domain なので、sayuno.me ゾーンがあるアカウントに **そのアカウントの認証で** デプロイする。
  別アカウントのトークンを使うときは `CLOUDFLARE_API_TOKEN`（権限: Workers Scripts:Edit, Workers Routes:Edit, Zone:Read, DNS:Edit）と `CLOUDFLARE_ACCOUNT_ID` を環境変数で渡す。
- 音源 8 曲（約 90 MB）も dist に入るが、mp3 は git には入れない。`public/tracks/index.json` の `source`（archive.org の元リリース）から `npm run tracks` で取得する。CI も同じ。
- **GitHub Actions**（`.github/workflows/deploy.yml`）: `main` への push で `npm ci` → 音源取得（キャッシュ）→ build → `cloudflare/wrangler-action` で deploy。
  リポジトリの Secrets に `CLOUDFLARE_API_TOKEN`（個人アカウントで「Edit Cloudflare Workers」テンプレート＋ Zone sayuno.me の DNS:Edit）と `CLOUDFLARE_ACCOUNT_ID` が必要。トークン未設定のうちはビルドだけ通してデプロイをスキップする。

## 動かす

```bash
export TYPESAFE_API_KEY=...   # dev サーバーの環境変数。クライアントには渡らない（vite.config.ts の /api/jev プロキシ）
npm install
npm run dev                    # http://localhost:5183
```

- **Demo track**: 128 BPM のテクノを合成して再生（intro → build → drop → breakdown → build → drop → outro）。
- **Audio file…**: 手元の曲。 **Mic / line-in**: DJ ミキサーの出力など（モニター出力はしない）。
- **Tracks**: `public/tracks/index.json` に並べた曲のプレイリスト（選択・再生・前後・シーク・自動で次へ）。
  デコード済みバッファはキャッシュし、再生中に次の曲を先読みデコードするので曲間・シーク・再スタートに空白が出ない。
  再生位置は毎秒 sessionStorage に保存し、リロード（HMR 含む）後は同じ曲の同じ位置から自動再開する。
  ブラウザの自動再生制限で AudioContext が止まっている場合は「クリックで再開」と出て、最初のクリック / キーで続きから鳴る。
  mp3 自体は git 管理外（`.gitignore`）。今入っているのは archive.org のネットレーベル音源 8 曲:

  | 曲 | ジャンル | ライセンス |
  | --- | --- | --- |
  | Kay Grove – Samba 440 / Night Walk [rest037] | latin / deep house | CC BY-NC-ND 3.0 |
  | 2loop – going in bedroom / tears of strong man [diginet008] | deep house | CC BY-NC-ND 2.5 |
  | djPiCi – quadro [diginet001] | tech-house | CC BY-NC-ND 2.5 |
  | A.J.S.A.R.S – Noro Virus [alw017] | minimal house | CC BY-NC-ND 2.0 DE |
  | AFM – Sometimes [MNF033] | house / minimal | **CC BY-SA 4.0** |
  | Yan Ots – Euro Attraction (AfroDisco Mix) [RAR004] | disco-house | CC BY-NC-SA 2.5 |

  NC / ND の曲は社外デモや公開時に差し替えること（AFM は BY-SA なので使いやすい）。
- `?audio=<url>` で URL 再生ボタンを追加（Vite の `/@fs/` 経由でローカルファイルも可）。
- `h` でパネル非表示、`f` で全画面。Mute はスピーカーだけ切って解析は続ける。

## MacVJ

[独立版を開く](http://127.0.0.1:5183/macvj.html) と、架空のMacのデスクトップが立ち上がる。数字でソフトを選び、英字で演出を呼び出す。同じキーで頭出し。実際のデスクトップや通知は映らない。

左の **Apps / Stage / Mix** で素材を探す。Apps の上段には Shift キーで呼び出す作品も含めてアプリごとに8〜14作（16拍）、下段には After Hours の10作（64拍）が並ぶ。Stage は会場向けの全画面素材、Mix は通し演奏を選ぶ。ページやアプリ名をクリックしても、いま流している映像は続く。サムネイルをクリックするか、そこに表示されたキーを押すと即座に切り替わる。数字キーはどのページからでも直接アプリに切り替わる。

緑の枠が再生中の素材。上部の素材名（Live / Hold / Black）をクリックすると再生位置を保ったままその素材の一覧に戻る。`Esc` でも戻り、FX と Audio を閉じる。共通エフェクトは **FX**、入力設定は **Audio** にまとめた。パネルを閉じても効果と音声入力は続く。

| キー | デッキ | Q | W | E | R | T | C · OKACHI DOMINO CLUB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Files | 巡回展 | 七色の音階 | 折り鶴 | 春の短冊 | 夜光標本.tif | お花見納品便 |
| 2 | Pixels | 五枚の影 | 始発の青 | ひとしずく | 唇の衛星 | 網点の瞳 | 餅ピザの広告 |
| 3 | Paths | 線のいぬ | 山の印 | 花暦 | 茶箱 | 全員こっち見た | 円周文字の皿 |
| 4 | Layout | 山路の初校 | イーハトーヴォ便り | 第八段の取扱い | 掌の字典 | 群舞 | 八等分（図１） |
| 5 | Interface | 試聴中 | 終電を延ばす | 花見の宿 | 押せないボタン | 雛壇マスター | 餅ピザ注文 |
| 6 | Motion | 花冷えの夜 | 折り目の記憶 | 春のマット | 波形の花 | ロトの渡り鳥 | ピザの番組ID |
| 7 | Model | 組紐 | 青磁 | 螺旋階段 | 風の屏風 | 金属の花 | 窯出しピザ |
| 8 | Print | 白桃標本 | のびる餅 | うなり | 三月の折本 | 低音印刷 | 二色のピザ |
| 9 | Call | 分身会議 | 共有の合わせ鏡 | リアクション花火 | 全員ミュート | 挙手の大波 | ピザ会議 |
| 0 | Type | 採字窓 | 変形レンズ | 暗室の春 | 一歯詰め | 写植指定 | ピザの露光 |
| `-` | Generate | 硝子の開花 | 富士に円盤 | 猫の手を増やす | 溶ける春 | 終点は深海 | 菱餅ピザの惑星 |
| `=` | Develop | 銀残し | 夜桜 | 白黒・赤フィルター | 虹の光漏れ | 反転 | 餅ピザ現像 |
| Enter | Mix | 春の制作室 | MacVJ | 入稿前夜 | 線と落書き | 全98ファイル | ピザ全12作 |

各アプリにはさらに `,`（雛壇）と `.`（ぼんぼり）がある。デスクトップやMixで同じキーを押すと12アプリを巡る。`1 ,` は月夜の海を渡る折り雛、`1 .` は雪洞回廊。`4 C` は小説『八等分』で、菱餅ピザは図１に登場する。`7 ,` と `7 .` で立体の質感を見比べられる。

### Mix · 通し演奏

サムネイルからMixを選ぶと、その下にMix名、再生位置、頭出しボタンが並ぶ。`←` `→` はそのMixの中で前後の1作へ移動する。下段のボタンか `Shift+数字` で場面の先頭へ。別のアプリやStageを挟んだら **Resume** か `Shift+Space` で直前のMixを途中から再開できる。

#### Mixを作る・編集する

1. **Mix → + New Mix** で新規作成。既存のMixは **Edit…** を開いて上部の一覧から選ぶ。元のMixを残すときは **Duplicate** で複製する。
2. 左側のサムネイルをクリックすると、右側の末尾に追加される。Apps、Stage、After Hours、Reels（MacVJとPress Nightの各場面）を組み合わせられる。
3. 行番号をドラッグするか ↑ ↓ で並べ替え、× で外す。**Beats** で各作品の長さを1〜1024拍の範囲で指定する。合計時間は128 BPM・1×での目安。
4. 名前を付けて **Save Mix** を押す。再生中のMixは元の順序と尺を保つ。新しい内容で再生するにはサムネイルを選び直す。プリセットを初期状態に戻すときは **Reset → Save Mix**。

MacVJ.app と `npm run dev` で起動したローカル版は、変更したプリセットと自作Mixをリポジトリ直下の [mixes.json](mixes.json) に保存する。アプリを移動して **Choose folder…** が出たら、`jev-vj` のフォルダを選ぶ。GitHubへの反映は手動。単体の `MacVJ.html` はビルド時点のMixを再生できるが、保存には対応していない。

#### 初期プリセット9本

`Enter` で「春の制作室」、デスクトップから `C` で菱餅ピザの通し演奏を始める。以下の時間は1×・128 BPMでの一周の長さ。

| Mix | 下段の頭出し | 長さ |
|---|---|---|
| Spring Studio / MacVJ / Loose Lines | 8場面 | 1分 |
| Press Night | 校正とエンディングを含む9場面 | 1分 |
| Pizza / Hina / Lanterns | 12アプリ。11・12番目はクリックか矢印で選択 | 1分 |
| Archive 98 | アプリ2本ずつの6組、ピザ、雛壇、ぼんぼり、文字詰め | 12分15秒 |
| After Hours | 各アプリの下段を同じ番号で巡る全10章・120作 | 60分 |

Meetの参加者、Fireflyの生成プロセスや候補画像はローカルの演出。会議への参加、生成サービスの呼び出し、画像の外部送信は行わない。

[2026年の作品・印刷技法と演出の対応表](docs/macvj-2026.md)

### Stage · HINA MATSURI

アプリの枠を外し、16:9 の画面全体に投影する。以下のキーで各列の先頭を呼び出し、`Q W E R T` または左右矢印で切り替える。数字でアプリに戻り、`Shift+Space` で中断したMixを再開する。起動時の引数は `--stage`。

| キー | Stage | Q | W | E | R | T |
| --- | --- | --- | --- | --- | --- | --- |
| ⇧Y | Hina | 炎の瞳 | 動くポスター | 明かりをつけろ。 | 炎の万華鏡 | 分割画面 |
| ⇧U | Tunnel | 青の等高線 | 漆の回廊 | 網点の織物 | 柱と日輪 | 六角の光軸 |
| ⇧I | Logo | 金属の積層 | 回転帯 | 点の波 | 重ね刷り | レンチキュラー |
| ⇧O | Lineup | ポスターと名簿 | 赤い光跡 | 伸縮する行 | 明朝と糸の花 | 活字ドラム |
| ⇧B | Banquet | 雛祭りと菱餅 | 雛DJ | 双盤 | 大宴会 | 盃 |

`Logo & Lineup…` でロゴを選び、演者を1行に1人ずつ入力する。名前だけでも `DJ | 名前` でもよい。最大64人。空欄ではイベントにまつわる言葉が流れる。Banquet の E・R・T では名簿から左下に出す演者を選べる。`No credit` で消える。名簿とロゴは端末内に保存する。ロゴの持ち込みは PNG・JPEG・WebP に対応。透過 PNG 推奨。

### Appsの一覧でShiftキーを使って選べる作品

たとえば **Apps → Interface** には **Button**（`5` → `R`）と **Multiplayer**（`5` → `Shift+Q`）が並ぶ。どちらもサムネイルをクリックして単独で再生できる。

| 数字 | ソフト | ⇧Q | ⇧W | ⇧E | ⇧R | ⇧T |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Finder | 最終の中の最終 | 整頓する | ゴミ箱を空にする | | |
| 2 | Photoshop | レイヤー複製 | 選択範囲 | 透明 | 目玉 | ヒストリー |
| 3 | Illustrator | ダイレクト選択 | 整列 | ブレンド 256 | アウトライン表示 | パスファインダー |
| 4 | InDesign | オーバーセット | 追い込み | ベースライングリッド | 見開き | プリフライト |
| 5 | Figma | 全員が編集中 | オートレイアウト | 無限プロトタイプ | | |
| 6 | After Effects | キーフレームの舞 | イージーイーズ | 残り1秒 | | |

| キー | 操作 |
| --- | --- |
| `/` / `⌫` / `← →` | ランダムに選ぶ / デスクトップへ戻る / 再生中の一覧やMixで前後の作品に移る |
| `Shift+Enter` / `Shift+Space` | After Hours 全120作を通し再生 / 中断した直前のMixに戻る |
| `Shift+1` 〜 `Shift+0` | Appsでは各アプリの下段10作、Mixでは選択中のMixの頭出し、Stageでは After Hours の第1章〜第10章 |
| `Shift+P` | Flow（音の強さに合わせて16拍ごとに進行速度を選択）→ 1× → 2× → ½×。After Hours は1×・128 BPMで一周60分 |
| `0` → `Q W E` | 「夜の底で、桃の花がひらく。」を採字、変形レンズで露光、暗室で現像。各16拍。起動オプション `--type` で採字から開始 |
| `3` → `Shift+K` | minamimon 一語を一組ずつ詰め、o の内側をパスで編集する |
| `4` → `Shift+K` | 欧文見開き『The South Gate』。右ページの字間を詰めると、行の中央にもう一語入る |
| `4` → `Shift+W` / `0` → `R` | minamimon を縦組みで追い込む / 写植で一歯ずつ詰める |
| `Z` / `U` | 初期設定のGlobalではアプリを切り替えても効果が続く。`Z` でPer Appと切り替え。`U` でリソのオン・オフ |
| `J K I N Y` | 蛍光ピンク版 / 青版 / 見当合わせ / 版ずれ / 自動。操作パネルやアプリのメニューにはかからない |
| `;` | Night / 原色。投影用に暗くするのは作品部分。書籍は紙色を保つ。効果を解除してもこの設定は続く |
| `A S D G` | 低音ズーム、ミラー、色反転、四分割。重ねがけ可 |
| `Space` / `B` / `X` | 静止・再生 / 暗転・復帰 / 暗転を含む全効果の解除 |
| `L` / `M` | 音源設定 / デモ曲・音声ファイルの消音 |
| `L` → Tab Audio（Chrome） | [Deeper Shades of House #947](https://www.youtube.com/watch?v=564PBTUf4Gg&t=426s) を別タブで再生 → そのタブを選択 → タブの音声も共有 |
| `L` → Mac Audio（Mac版、macOS 14.2以降） | 音楽を再生 → Refresh → 再生アプリを選択 → Mac Audio。初回はシステムオーディオの録音を許可。ブラウザは全タブが対象。All Apps はMac全体。Stop で取り込み終了 |
| `L` → Audio File（Mac版・ブラウザ版） | [公式ページ](https://www.deepershades.net/dsoh-shows/deeper-shades-of-house-947-guest-mix-by-kat-la-kat.html) の「Download 1st Hour」で保存したMP3を選択。下のバーで再生位置を変更 |
| Listen / Sync / Hold / Tap | 拍を検出中 / 入力に同期 / 直前のテンポを維持 / 手動指定 |
| `P` / `O` | タップテンポ / 自動検出に戻す。音源なしでは128 BPM |
| `V` / `H` / `Esc` / `F` | 映像出力の開始・停止 / パネル切り替え / パネル表示 / 全画面 |

Globalで `8` のPrintを開くと「Ink Hold」がオンになる。たとえば `8 → J → 2 → 5` でピンク版をPhotoshop、Figmaへ引き継げる。`U` でリソだけ、`X` で全効果を解除する。解除後もRISOの原稿自体は二色刷り。通し演奏の自動カットは効果設定を変えない。

### Lightroomで会場を撮る

1. **Apps → Develop** をクリックすると、再生を続けたまま一覧の上に入力欄が開く。`=` で現像画面に直接切り替えることもできる。「Open Photo」か画像のドロップでも持ち込める。
2. 「Start Camera」か `[` で開始する。初回はカメラの許可が必要。映像が届くと「Live」に変わり、現像画面にカメラの映像が出る。別の映像を再生しながら接続している場合は、接続中に別の一覧へ移ると取り込みをキャンセルできる。Mac版で拒否済みなら「Camera Settings…」から許可した後、もう一度開始する。マイクの選択は `L` で別に行う。
3. `Q W E R T` で現像を切り替える。`,` と `.` はそれぞれ雛壇とぼんぼりを二重露光する。`]` でJPEGを保存し、その瞬間を現像画面に固定する。固定中でも続けて撮影できる。「Go Live」で映像に復帰する。
4. `\` または「Record」で無音録画を開始・終了する。カメラを停止するには `[` をもう一度押す。別のアプリや通し演奏へ映像を切り替えたときも録画を終了してカメラを切る。

保存対象は加工前のカメラ映像。Mac版は `~/Pictures/MacVJ/` にJPEGとMOVを保存する。ブラウザ版はダウンロード先に保存し、動画形式はブラウザによって変わる。現像後の画面を使う場合は `V` で映像出力を開始する。撮影中に `Space` で演奏を静止してもカメラと録画は継続する。

### MacアプリとVDMX6

```sh
npm run macvj                     # macOS と Swift 6 でローカル用のアドホック署名版をビルド
open video/out/macvj/MacVJ.app    # または末尾に --args --syphon --showreel を追加
```

1. MacVJで `L` を押し、ミキサーなどの入力機器を選んで「Start Input」。初回はmacOSのマイク使用を許可する。録音やスピーカーへの返しは行わない。機器の変更時は「Refresh」後に選び直し、もう一度開始する。
2. `V` で「Syphon • Waiting」にする。送信時に `/Applications/VDMX6.app/Contents/Frameworks/Syphon.framework` を読み込む。映像は操作パネルを除いた1600×900、上限30 fps。起動引数に `--syphon` があれば起動時に送信を開始する。
3. VDMX6のレイヤーの「Use Source」でSyphonの「MacVJ」を選ぶ。受信中はMacVJ側が「Syphon • Live」に変わる。同じレイヤーで別の素材を選び、必要なときにMacVJを再選択できる。[VIDVOXの映像入力ガイド](https://docs.vidvox.net/vdmx/vdmx_media_types)

ブラウザでは `V` で映像専用の別窓を開く。`npm run macvj:html` でオフライン用の `video/out/macvj/MacVJ.html` を作れる。ブラウザの動作確認には `video/` の依存関係とPlaywright用Chromiumを用意して `node video/macvj-test.mjs` を実行する。

### Jev VJから演奏する

[雛壇と雪洞](http://127.0.0.1:5183/?set=festival) は通し版と24作。[雛壇](http://127.0.0.1:5183/?set=hinaFiles) と [ぼんぼり](http://127.0.0.1:5183/?set=lampFiles) は各12作。

[春の制作室](http://127.0.0.1:5183/?set=files) は通し版と40作。[Finder〜InDesign](http://127.0.0.1:5183/?set=printFiles) と [Figma〜RISO](http://127.0.0.1:5183/?set=screenFiles) で20作ずつ選べる。

[OKACHI DOMINO CLUB](http://127.0.0.1:5183/?set=club) は通し版、[Meet〜Lightroomの20作](http://127.0.0.1:5183/?set=studioFiles)、[菱餅ピザの12作](http://127.0.0.1:5183/?set=pizzaFiles) を収録。Jev VJと動画書き出しではLightroomの作例を使う。

[Jev VJのMacVJセット](http://127.0.0.1:5183/?set=macvj) では従来のキー配置で `1` が通し版、`2`〜`0` がFinder、Figma、After Effectsの各3作。Viteの起動中に以下で書き出せる。

```sh
node video/reel.mjs --festival       # video/out/festival/festival.mp4
node video/reel.mjs --festival --clips # video/out/festival/clips/ 24本
node video/reel.mjs --club           # video/out/club/club.mp4
node video/reel.mjs --club --clips   # video/out/club/clips/ 32本
node video/reel.mjs --files          # video/out/files/files.mp4
node video/reel.mjs --files --clips  # video/out/files/clips/ 40本
node video/reel.mjs --macvj          # video/out/macvj/macvj.mp4  60秒、音付き
node video/reel.mjs --macvj --clips  # video/out/macvj/clips/     7.5秒の無音素材9本
```

## 入稿前夜（Jev VJ）

[演奏画面を開く](http://127.0.0.1:5183/?set=nyuko) と、架空の制作ソフトでひな祭りのポスターを作る32小節が始まる。保存ダイアログもカーソルも映像の一部。ファイルの保存や削除は行わない。

| キー | 画面 | 左から順に |
| --- | --- | --- |
| `1` | 通し版 | 入稿前夜（32小節） |
| `2 3 4 5 6` | 暗室 | レイヤー複製、選択範囲、透明、目玉、ヒストリー |
| `7 8 9 0 q` | 作図 | ダイレクト選択、整列、ブレンド、アウトライン、パスファインダー |
| `w e r t y` | 組版 | オーバーセット、追い込み、ベースライングリッド、見開き、プリフライト |

同じキーを押すと頭出し。個別の15作は各4小節。音源がないときは128 BPMで進む。このリンクではJevによるシーンの自動切り替えを止めている。`h` でパネルを開き、Resume Jev で再開できる。

Vite の起動中に次のコマンドで `video/out/nyuko/` に書き出す。いずれも1920×1080、48 fps。

```sh
node video/reel.mjs --nyuko           # nyuko.mp4     60秒、デモ曲と打鍵音・クリック音入り
node video/reel.mjs --nyuko --clips   # clips/        7.5秒の無音素材15本
```

## 春の三景

[春の三景を開く](http://127.0.0.1:5183/?set=encore)　`1` 瞳の池 · `2` 足元の本番 · `3` 雛のふところ

[10作の試写順、講評、参照作品、再生方法](docs/etudes.md) · [プロジェクト用スキル vj-art-direction](.agents/skills/vj-art-direction/SKILL.md)

## 桃の節句の40作

`npm run dev` で起動し、下のリンクを開くと、各セットの先頭から順に `1234567890` と `qwertyuiop` に割り当てられる。リンクを開くだけなら保存済みの並び順と候補は変わらない。パネルは `h`、全画面は `f`、ログは `m` で切り替える。

| セット | 作品数 | 内容 |
| --- | ---: | --- |
| [春の20作](http://localhost:5183/?set=spring) | 20 | 桃の枝、貝合わせ、流し雛などの立体8作と、縦横の組版や活字を使う12作 |
| [MeMe 2024](http://localhost:5183/?set=meme) | 10 | [講座別の作例と出典](docs/meme-2024.md)。画面下に参照作品と作者を表示 |
| [3D Mix](http://localhost:5183/?set=depth) | 10 | タービン、水上の鳥居、鯉、天球儀、重力レンズなど |
| [トンネル](http://localhost:5183/?set=tunnels) | 7 | 春と3D Mixから、ぼんぼりや結晶の中を通り抜ける7作を抜粋 |

通常の画面でも Scenes の各ボタンで Jev の候補を絞れる。「組版」は春の20作のうち12作。すぐ映したいときは作品名をクリックする。

### 試写版と個別素材の書き出し

Vite の起動中に、リポジトリのルートから実行する。Node.js、`video/` の依存関係、Playwright の Chromium、ffmpeg が必要。

```sh
node video/reel.mjs           # video/out/hinamatsuri-vj.mp4  128 BPM の合成デモ音源入り
node video/reel.mjs --clips   # video/out/clips/  各4小節・7.5秒の無音MP4
```

どちらも 1920×1080、24 fps。個別素材は小節の頭で切り替えるカット用。映像の始点と終点は作品によって異なる。

## ビジュアルのプラグイン

`src/plugins/` にシェーダーや TS ファイルを置くと、起動時に自動でシーン / FX として読み込まれる。実行中のドロップでも追加でき、追加したものはリロード後も残る。
書き方は [src/plugins/README.md](src/plugins/README.md)。いま同梱しているもの:

| 形式 | シーン | FX |
| --- | --- | --- |
| ISF（`isf/*.fs`） | 5 | 5 |
| Shadertoy（`shadertoy/*.glsl`） | 5 | – |
| Jev GLSL（`glsl/*.frag`） | 4 | – |
| three.js（`three/*.scene.ts`） | 15 | – |
| 桃の節句の立体（`spring/*.scene.ts`） | 8 | – |
| 組版（`press/*.scene.ts`） | 12 | – |
| 春の三景（`etudes/encore.scene.ts`） | 3 | – |
| 入稿前夜（`nyuko/nyuko.scene.ts`） | 16 | – |
| MacVJ（`nyuko/nyuko.scene.ts`） | 10 | – |
| 春の制作室（`nyuko/nyuko.scene.ts`） | 41 | – |
| OKACHI DOMINO CLUB（`nyuko/nyuko.scene.ts`） | 33 | – |
| MeMe 2024（`after/*.scene.ts`） | 10 | – |
| Canvas 2D（`canvas/*.scene.ts`） | 5 | 3 |

FX はパネルで off / jev (AI) / auto / beat / on を選ぶ。jev (AI) にした FX からは Jev の合議が 1 つを選ぶ。

## MAGI: 3 体の Jev で合議する

`src/director.ts`。同じ Jev に **立場だけ変えた state** を渡し、3 リクエストを並列で投げる（`src/jev.ts` の `UNITS`）:

| unit | 立場 | 傾向 |
| --- | --- | --- |
| MELCHIOR·1 | 科学者 | 数値と展開の整合。根拠がなければ切り替えない |
| BALTHASAR·2 | 母 | フロアの疲れと流れ。連続性重視、強い刺激は短く |
| CASPER·3 | 女 | 直感と美意識。コントラスト、意外性、GLSL/three.js を積極的に |

各 unit の「提案」= `switch_now ≥ 0.5` なら `scene`、それ以外は維持。決議はコード側: Choice は多数決（割れたら確率の合計）、Noul/Score は平均。
2/3 が切替を提案するか、合議の `switch_now` と古さのルールを満たせば **可決** → 切替。ホールド中・切替中なら **否決**。誰も提案しなければ **維持**。
各 unit には最終決議への **賛成 / 反対** が付く。

審議は画面全体に薄く流れる **CLI 風ログ**（`src/terminal.ts`）で見せる: `審議開始` → 3 体の回答が届いた順に 1 行ずつ（提案 / switch / phase / int / drop / kime / latency）→ `合議` → 決議。
ログは 2 層: **解析ストリーム**は小節ごとに 1 行。今の小節はプロンプトのすぐ上で `bar 42 ●●○○ ▃▅__ e0.82 sub0.71` のようにビートごとに埋まっていき（拍ごとの音圧をスパークラインに）、小節が終わると `bar 42 ●●●● ▃▅▇▆ 128.1bpm e0.82 sub0.74 bf0.55 … on12 trend +0.03` として確定してログに入る。
各審議の先頭には **入力の要約行**（`入力 :: 音圧 0.66 (相対 0.92) 層[キック、ベースライン、…] 傾向 e↑ bass→ hi↑ on→ | scene=tunnel age=12 prev=[…] 前回=build ctx="…"`）が出るので、何を見てどう答えたかが並んで読める。
サイドパネルの「#N 入力 (state) → 出力 (answers) を見る」を開くと、送った state の JSON 全文と 3 体の回答・合議結果が見られる。
**決議**（可決 / 否決 / 維持 / 決め場）は文字の太さ・サイズはそのままに、全幅の色帯＋反転バッジ＋▶ で目立たせる（可決＝緑、否決＝赤、維持＝橙、決め場＝黄）。
最下行は `jev@sayu_nomu_:~$ ●○○○ bar 42 · 128bpm ▮▮▮▯▯ · tunnel int0.61 cold · build · armed→strobe · MAGI… █` のプロンプト 1 行に集約（旧 HUD は削除）。20 秒より古い行は徐々に薄くなる。
テキスト系オーバーレイはステージとは別の透明キャンバスに描くので、シーンの残像フェードに巻き込まれない。
DSP のドロップ検知や arm もログに出る。`m` で表示切替、パネルのチェックで単体 Jev に戻せる。
3 並列でも往復は 0.25〜0.5 s、コストは 3 倍（≈ $0.15/h）。

## Jev のトークンを抑える

1 呼び出しの入力は約 4k tokens（以前は 5.5k）。内訳は「質問の選択肢」が大半なので、そこを削っている:

- シーンの選択肢は `SCENE_SHORT`（`src/jev.ts`、1 つ 30 字前後）を使う。人が読む `description` はパネル用で、Jev には送らない。
- 先読み質問（`drop_scene`, `kime_on_drop`）は「ドロップが来そうなとき」だけ聞く（直前の合議が drop / steady で drop_soon < 0.3、armed なし、定期審議 → 省略。ログに `先読み省略`）。
- `recent_bars` は 8 小節、各質問の文言も短縮。
- **MAGI の使い方**（パネルの「Context for Jev」欄）: `常時 3 体` / `変化時のみ 3 体（定期は 1 体）` / `1 体だけ`。3 体は 1 審議 = 3 リクエストなので、「変化時のみ」にすると定期審議が 1/3 になる。
- **候補を絞る**（Scenes 欄のプリセット / チェック）: 選択肢が 17 → 5 になれば 1 呼び出しあたりさらに約 700 tokens 減る。

目安（1 審議あたり）: 常時 3 体・全質問 ≈ 12k、変化時のみ 3 体 ≈ 4〜12k、1 体＋先読み省略＋候補 5 個 ≈ 2.5k。

## リクエスト数の抑制（`src/director.ts`, `src/features.ts`）

3 体並列なので 1 審議 = 3 リクエスト。無駄な審議を落とす仕組みが 3 つ:

1. **ジャンプ検知のヒステリシス**: `BarAggregator` が「高エネルギー状態か」を持ち、surge は状態に入る瞬間（または入った時の音圧よりさらに 25% 上がった時）だけ、cut は状態から出る瞬間だけ報告する。キック復帰（`kickReturns`）は常に報告。
   さらに `Director.onJump` は同種のジャンプ起因の審議を 4 小節あけないと再発火しない（armed の即 cut は 0 ms のまま）。
2. **変化がなければ定期審議をスキップ**: 前回審議時の直近 2 小節要約（e / sub / bf / mid / high の平均、onsets）と比べ、差が全部 0.05 未満・onsets ±2 以内・armed なし・シーン age < 16 なら送らず `変化なし → skip` とログだけ出す。
3. **落ち着いていれば間隔を伸ばす**: 前回の合議が drop / steady で switch_now < 0.3、drop_soon < 0.3、armed なしなら次の定期審議を 4 小節後に（それ以外は設定値の 2 小節）。

パネルの `calls` 行に「審議数 · skip 数 · next +N」が出る。

## 決め場のロゴ（BAKUROCHO DOMINO CLUB PRESENTS 🍲闇鍋🍲）

`src/logo.ts`。Jev に 2 問追加:
- `kime`（Noul）: 今が決め場か。合議の平均 ≥ 0.6、または過半数が ≥ 0.5 かつ平均 ≥ 0.5 で **8 小節表示**、その後 **16 小節のクールダウン**。表示中に kime < 0.25 が出れば早めに引っ込める。
- `kime_on_drop`（Noul、先読み）: ドロップが来たらその瞬間は決め場か。`drop_scene` と一緒に arm され、DSP がドロップを検知した瞬間にシーン cut と同時にロゴが出る。

規定値はメイン「🍲闇鍋🍲」（大）＋サブ「BAKUROCHO DOMINO CLUB PRESENTS」（小、字間広め、上に配置）。パネルでメイン / サブ / サブの上下を変えられる。
演出: 黒帯が中央から開き、文字が左から右へワイプイン、ビートで微かに脈動、オンセットでパレット色のゴーストがずれる。`l` キーか「Logo now」で手動トグル（VJ の override）。

### フォント（Google Fonts）

パネルの Fonts 欄に Google Fonts の family 名を入れると、その場で読み込んで使う（`src/fonts.ts`）: ロゴ和文 / ロゴ欧文 / CLI ログの 3 か所。
`fonts.googleapis.com/css2` の stylesheet を regular・700・900 の 3 本注入し（存在しない weight は自分のリンクだけ失敗する）、
`document.fonts.load` に実際に描く文字列を渡して和文の unicode-range サブセットまで確実に取る。届いた中で一番重い weight をロゴに使う。
選択は localStorage に保存。プルダウンには候補が常に全部出る。候補にない family はテキスト欄に入れて Enter で追加・読み込み。

**ランダム切替**: 「ロゴのフォントをランダム切替」を入れると、候補の和文 / 欧文フォントをすべて先読みしてから、指定秒（既定 0.4 s、0.05 s 刻み）ごとにメイン行とサブ行のフォントを別々にランダムに差し替える。「ビート同期」にすると秒ではなくビートごとに切り替わる。文字サイズは各フォントで画面幅に合わせて再計算される。切替を切ると選んでいたフォントに戻る。

## Spotify（この Mac で鳴っている曲）に同期する

- **曲名の同期**: dev サーバーが AppleScript で Spotify の再生中トラックを読む（`/api/spotify`、2 秒ごとにポーリング）。
  パネルに表示し、再生中なら「Spotify で再生中: アーティスト「曲名」」を Jev の `context` に足す。初回は macOS の
  オートメーション許可ダイアログ（node → Spotify）を許可する。
- **音声の同期**: ブラウザは他アプリの音を直接は取れない。2 経路:
  1. **System audio** ボタン → 画面共有ダイアログで「システム音声を共有」を選ぶ（Chrome / macOS 13+ で画面全体を選んだとき）。映像トラックは即破棄、音声だけ解析、モニター出力なし。
  2. BlackHole 等の仮想オーディオデバイスを入れ、Audio MIDI 設定で「複数出力装置」（スピーカー + BlackHole）を作って Spotify の出力にし、
     **Mic / line-in** の input で BlackHole を選ぶ。`brew install --cask blackhole-2ch`（要管理者）。
  Spotify のアプリ内再生（Web Playback SDK）は DRM のため AnalyserNode に通せない。

## Jev に何を渡し、何を聞くか

`src/jev.ts`。state は「小節ごとの数値要約 + セットの文脈（今のシーン、経過小節、直前の判断）+ ユーザーが書く文脈（ジャンル・狙い）」。
questions は独立した 8 問を 1 リクエストで並列に聞く:

| id | 型 | 使い方 |
| --- | --- | --- |
| `phase` | Choice | intro / build / drop / breakdown / steady / outro。HUD 表示と arming の条件 |
| `drop_soon` | Noul | ≥ 0.5 で `drop_scene` を arm（12 小節有効） |
| `drop_scene` | Choice | **先読み**。ドロップが来たときだけ使う。DSP がドロップ検知 → 0 ms で cut |
| `switch_now` | Noul | シーン切替の判断。コード側でシーンの古さと合成 |
| `scene` | Choice | 次のシーン |
| `intensity` | Score 0–4 | 映像の激しさ（renderer が毎フレーム参照） |
| `palette` | Choice | 色調（1 小節かけて補間） |
| `transition` | Choice | cut / crossfade / flash |

方針はコードが持つ（`src/director.ts`）: 切替は `switch_now ≥ 0.5`、16 小節以上同じなら `≥ 0.3`、32 小節で強制。armed 後の cut は 4 小節ホールド。

## 限界・次にやること

- 曲の**最初のドロップ**は誰にも分からない。相対値の基準が固まる前（16 小節未満）は Jev も「drop」と言いがち。
  実運用では前の曲からの連続で解消する。
- 歌詞・ボーカルは未対応。STT（Whisper 等）でテキスト化すれば Jev にそのまま渡せる（音→文字→判断）。
- Hydra / TouchDesigner / Resolume には OSC か MIDI で判断結果を送る形が現実的。

## シーン（12 種）

Canvas 2D（`src/scenes/index.ts`）: particles / tunnel / grid / strobe（8 小節上限）/ kaleido / waves。
GLSL・three.js（`src/gl/`）: 1 つの WebGLRenderer を共有し、描いたフレームを 2D ステージに blit するので 2D シーンと同じようにクロスフェードできる。
内部解像度は 0.75 倍（`GL_SCALE`）。

| id | 種類 | 内容 |
| --- | --- | --- |
| warp | fragment shader | domain-warped fbm。低域で歪みが深まる |
| lattice | fragment shader（レイマーチ） | 無限格子を前進。速度・ねじれが音圧連動 |
| julia | fragment shader | ジュリア集合が低域で呼吸、ビートでズーム |
| voronoi | fragment shader | セルがビートで点灯、境界が高域で光る |
| galaxy | three.js Points（6 万点、頂点シェーダ） | 渦が低域で膨らみ、ビートで広がる |
| terrain | three.js wireframe mesh | 波形を地形にして流す。シンセウェーブの太陽つき |

### ひな祭り素材（`group: 'hina'`）

| id | 種類 | 内容 |
| --- | --- | --- |
| hina_petals | Canvas 2D | 桃の花びらが舞い、ビートで舞い上がり花が咲く |
| hina_dan | Canvas 2D | 金屏風・緋毛氈の七段飾り。ぼんぼりが低域で灯り、人形がビートで揺れる |
| hina_mochi | GLSL | 菱餅三色の菱形タイルが流れ、ビートでめくれる |
| seigaiha | GLSL | 青海波が上へ流れ、低域で波紋が呼吸、ビートで一つの波が光る |
| hina_pizza | GLSL | イベント KV と同じシェーダ。菱餅・桃色サラミ・バジルのピザと三段の緋毛氈。ビートで一切れが飛び出し、金の縁が光る。`/kv.html` で 1:1 のキービジュアルとして書き出せる |
| hina_dan3d | three.js | 立体の七段飾り。プリミティブ組みの人形、点光源のぼんぼり、金屏風、花びら。カメラが回り込む |

パレット `hina`（桃・若草・白に金）も Jev の選択肢に入っている。

### 素材を選ぶ UI（Scenes）

パネルの Scenes 欄。**チェック**で Jev の候補に入れる / 外す（外した素材は state と criteria から消えるので選ばれない）。
プリセット: すべて / ひな祭り / 2D / GLSL・3D。**名前をクリック**で今すぐ cut（8 小節ホールドして合議に上書きされない）。数字キー 1〜9, 0 でも切替。今出ている素材は緑で表示。

シーンを足すには `makeShaderScene({ id, group, name, description, frag })` に GLSL を渡すだけ（`common.glsl` の音声 uniform が使える）。
`description` はそのまま Jev の選択肢の説明になるので、どんな場面に合うかを日本語で書く。
